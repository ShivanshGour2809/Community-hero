# Design System — Community Hero (Civic Welfare & Infrastructure Identity)

<!-- impeccable:design-schema 1 -->

## Design Thesis

Community Hero serves everyday residents, municipal engineers, and city administrators. The visual world draws directly from civic infrastructure, urban cartography, and public service ledgers: warm sun-lit limestone paper grounds, trustworthy Deep Forest Green for citizen action and verified repair outcomes, Institutional Navy Blue for municipal authority and audit accountability, and Muted Terracotta Orange for urgent hazard pins and active engagement.

## Color Tokens

### Light Theme (Primary Daylight Civic Experience)
- `bgCanvas`: `#F7F4EE` (Warm Limestone Off-White — comfortable, paper-like ground without cold glare)
- `bgSurface`: `#FFFDF9` (Crisp Warm Ivory — primary elevated panels, forms, and navigation bar)
- `bgSurfaceMuted`: `#EFECE4` (Sandstone — secondary bands, input wells, structured tables)
- `bgSurfaceTint`: `#EAF3EE` (Soft Civic Sage — citizen safeguard wells, verified callouts)
- `borderHairline`: `#DFDAD0` (1px architectural limestone divider)
- `borderStrong`: `#C5BEB0` (Grounded form field and secondary button borders)
- `textPrimary`: `#15221C` (Deep Botanical Ink — >14:1 contrast)
- `textSecondary`: `#44514B` (Slate Olive — >7:1 contrast for body prose)
- `textMuted`: `#626E68` (Muted Stone — >4.6:1 contrast for captions)
- `brandPrimary`: `#165B43` (Deep Forest Green — primary citizen CTAs, trust anchors)
- `brandPrimaryPressed`: `#0E4230`
- `brandSecondary`: `#1B365D` (Civic Navy Blue — institutional header accents, footer, public authority cues)
- `accentAction`: `#C24D17` (Muted Terracotta Orange — active markers, citizen urgency cues; `#FEF1EA` tint)
- `accentVerified`: `#165B43` (Forest Emerald — `#EAF3EE` background, `#B8D9C8` border)
- `statusWarning`: `#A8530A` (`#FEF5EB` surface, `#F5D6B3` border)
- `statusDanger`: `#B42318` (`#FEF2F2` surface, `#F9C6C2` border)
- `statusInfo`: `#1B365D` (`#EDF1F7` surface, `#C3CFE2` border)
- `footerBg`: `#162438` (Deep Civic Navy Footer)

### Dark Theme (Field Night & Low-Light Ops)
- `bgCanvas`: `#0D1512`
- `bgSurface`: `#131E1A`
- `bgSurfaceMuted`: `#1B2923`
- `bgSurfaceTint`: `#153126`
- `borderHairline`: `#25362E`
- `borderStrong`: `#364D42`
- `textPrimary`: `#F4F2EC`
- `textSecondary`: `#CBD2CD`
- `textMuted`: `#92A098`
- `brandPrimary`: `#2A8C66`
- `brandPrimaryPressed`: `#227354`
- `brandSecondary`: `#5B85BD`
- `accentAction`: `#E06D37`

## Typography & Script Support

- **Latin / UI Stack:** `Inter`, system geometric sans (`-apple-system`, `SF Pro Text`, `Roboto`, `Segoe UI`), tabular numbers (`tabular-nums`) for complaint IDs, live metrics, and timestamps.
- **Indic Scripts (Hindi, Marathi, Gujarati):** `Noto Sans Devanagari` & `Noto Sans Gujarati` with expanded vertical line-height (`>= 1.45` body, `>= 1.25` headings) to keep Devanagari & Gujarati matras unclipped.

## Layout & Anti-Slop Principles

- **Distinct Page Topologies:** Home combines an asymmetric 12-column hero + live map ledger, an illustrated street-level workflow band (`Report Issue → AI Analysis → Authority Assignment → Resolution → Citizen Verification`), an editorial numbered participation list alongside a sage Civic Safeguards ledger, and live neighborhood complaint rows. About, Founders, Track, Report, and Legal pages each follow distinct, content-led structures instead of repeating identical card grids.
- **Zero Decorative Noise:** No neon accents, no purple/pink gradients, no glassmorphism, no emoji icons (`lucide-react-native` strokes only), and no fabricated testimonials or fake counts.
