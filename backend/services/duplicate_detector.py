"""
AI Duplicate Complaint Detection Engine
Uses:
- Haversine formula for geographic proximity matching (meters)
- Scikit-Learn TfidfVectorizer + cosine_similarity for text vector similarity
- Safe policy:
  * High-confidence matches auto-link to masterTicketId while preserving the citizen's own report.
  * Uncertain/moderate matches are NEVER auto-merged; they are flagged for Authority review.
"""
import math
from typing import List, Optional
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Geographic proximity thresholds (in meters)
STRONG_GEO_RADIUS_M = 150.0
MAX_GEO_RADIUS_M = 500.0


def haversine_distance_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Compute great-circle distance in meters between two GPS points."""
    earth_radius_m = 6371000.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return earth_radius_m * c


def detect_duplicates(
    description: str,
    latitude: float,
    longitude: float,
    category: Optional[str],
    existing_complaints: List[dict],
) -> dict:
    """
    Compare a newly submitted complaint against existing complaints in the database.

    Returns:
      - isDuplicateDetected: bool (high confidence match found)
      - needsAuthorityReview: bool (uncertain match flagged for manual authority review)
      - recommendedMasterTicketId: str | None
      - associatedReportCount: int (total citizens reporting the master issue)
      - message: str | None
      - candidates: list[dict] (top matching complaints with distance, text similarity, combined score)
    """
    active_pool = [
        c for c in existing_complaints
        if c.get("status") not in ("Rejected",)
        and c.get("latitude") is not None
        and c.get("longitude") is not None
        and (c.get("description") or "").strip()
    ]

    if not active_pool or not (description or "").strip():
        return {
            "isDuplicateDetected": False,
            "needsAuthorityReview": False,
            "recommendedMasterTicketId": None,
            "potentialDuplicateOf": None,
            "associatedReportCount": 0,
            "message": None,
            "candidates": [],
        }

    # Pre-filter by geographic radius to keep vectorization fast & hyperlocal
    nearby = []
    for c in active_pool:
        dist_m = haversine_distance_meters(
            float(latitude), float(longitude), float(c["latitude"]), float(c["longitude"])
        )
        if dist_m <= MAX_GEO_RADIUS_M:
            nearby.append((c, dist_m))

    if not nearby:
        return {
            "isDuplicateDetected": False,
            "needsAuthorityReview": False,
            "recommendedMasterTicketId": None,
            "potentialDuplicateOf": None,
            "associatedReportCount": 0,
            "message": None,
            "candidates": [],
        }

    # Build TF-IDF corpus: index 0 is new complaint, indices 1..N are nearby existing complaints
    corpus = [description.strip()] + [c["description"].strip() for c, _ in nearby]
    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2),
        lowercase=True,
    )
    tfidf_matrix = vectorizer.fit_transform(corpus)
    similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

    candidates = []
    for idx, (comp, dist_m) in enumerate(nearby):
        text_sim = float(similarities[idx])
        geo_score = max(0.0, 1.0 - (dist_m / MAX_GEO_RADIUS_M))
        cat_match = bool(
            category and comp.get("category") and category.lower() == comp.get("category", "").lower()
        )
        cat_bonus = 0.10 if cat_match else 0.0

        # Weighted combination: text similarity (55%) + geographic proximity (35%) + category bonus (10%)
        combined_score = min(1.0, (0.55 * text_sim) + (0.35 * geo_score) + cat_bonus)

        # Resolve root master ticket ID so duplicates point to the original master ticket
        root_master_id = comp.get("masterTicketId") or comp["complaintId"]

        # Classification thresholds
        if dist_m <= STRONG_GEO_RADIUS_M and text_sim >= 0.30 and combined_score >= 0.60:
            match_tier = "high_confidence"
        elif combined_score >= 0.40 or (dist_m <= 250.0 and text_sim >= 0.18):
            match_tier = "uncertain_needs_review"
        else:
            continue

        # Count how many existing reports belong to this master ticket
        associated_count = sum(
            1
            for item in active_pool
            if item["complaintId"] == root_master_id or item.get("masterTicketId") == root_master_id
        )

        candidates.append({
            "complaintId": comp["complaintId"],
            "masterTicketId": root_master_id,
            "description": comp["description"][:140],
            "category": comp.get("category", "Other"),
            "status": comp.get("status", "Submitted"),
            "distanceMeters": round(dist_m, 1),
            "textSimilarity": round(text_sim, 3),
            "geoScore": round(geo_score, 3),
            "combinedScore": round(combined_score, 3),
            "matchTier": match_tier,
            "associatedReportCount": associated_count,
        })

    candidates.sort(key=lambda x: x["combinedScore"], reverse=True)

    if not candidates:
        return {
            "isDuplicateDetected": False,
            "needsAuthorityReview": False,
            "recommendedMasterTicketId": None,
            "potentialDuplicateOf": None,
            "associatedReportCount": 0,
            "message": None,
            "candidates": [],
        }

    top = candidates[0]
    if top["matchTier"] == "high_confidence":
        return {
            "isDuplicateDetected": True,
            "needsAuthorityReview": False,
            "recommendedMasterTicketId": top["masterTicketId"],
            "potentialDuplicateOf": None,
            "associatedReportCount": top["associatedReportCount"] + 1,
            "message": "This issue has already been reported by other citizens.",
            "candidates": candidates[:5],
        }

    # Uncertain match: DO NOT auto-merge; route to authority review queue
    return {
        "isDuplicateDetected": False,
        "needsAuthorityReview": True,
        "recommendedMasterTicketId": None,
        "potentialDuplicateOf": top["masterTicketId"],
        "associatedReportCount": top["associatedReportCount"],
        "message": (
            f"Possible nearby similar report ({top['masterTicketId']}, {top['distanceMeters']}m away). "
            "Flagged for municipal authority review without auto-merging."
        ),
        "candidates": candidates[:5],
    }
