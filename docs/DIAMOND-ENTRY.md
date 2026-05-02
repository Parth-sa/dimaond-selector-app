# Diamond Import Excel Format

## Excel Columns (Copy This Header Row)

### REQUIRED (Must Have)
| A | B | C |
|---|---|---|
| Cts | Color | Purity |
| 1.0 | D | VS1 |
| 1.5 | E | VS2 |
| 2.0 | F | SI1 |

### OPTIONAL (Auto-Filled if Empty)
| D | E | F | G | H | I | J | K | L | M |
|---|---|---|---|---|---|---|---|---|---|
| Shape | Lab | Cut | Polish | Symm | PartyValue | MFGID | ReportNo | CertificateUrl | ImageUrl |
| round | GIA | EX | EX | EX | 5000 | SKU001 | GIA12345 | https://... | https://... |

---

## Complete Excel Template

```
| A          | B   | C    | D      | E   | F   | G      | H      | I      | J      | K        | L         | M                | N               |
|------------|-----|------|--------|-----|-----|--------|--------|--------|--------|--------|----------|-----------|------------------|-----------------|
| Cts        |Color|Purity|Shape   |Lab  |Cut  |Polish |Symm   |PartyValue|MFGID |ReportNo |CertificateUrl      |ImageUrl         |Origin|
| 1.00      |D    |VS1   |round  |GIA  |EX   |EX     |EX     |5000    |R001   |GIA12345 |https://...      |https://...      |India |
| 1.50      |E    |VS2   |oval   |IGI  |EX   |VG     |EX     |6500    |O001   |IGI67890 |https://...      |https://...      |USA  |
| 2.00      |F    |SI1   |emerald|GIA  |VG   |VG     |GD     |8000    |E001   |GIA11111 |https://...      |                  |      |
```

---

## What Gets Auto-Generated (You DON'T Need to Enter)

| Field | Auto-Generated | Example |
|-------|--------------|---------|
| **id** | ✅ Yes | `diamond-1`, `diamond-2`... |
| **sku** | ✅ Yes | From MFGID or auto-generated |
| **title** | ✅ Yes | `Round 1.00 ct D VS1` |
| **variantId** | ✅ Yes | Fetched from Shopify automatically |
|compatibleSettingIds| ✅ Yes | Calculated from carat/shape |
| **publishedAt** | ✅ Yes | Current timestamp |
| **publicationState** | ✅ Yes | Based on availability |

---

## Required Only: 3 Columns

```
| A   | B   | C    |
|-----|-----|------|
| Cts |Color|Purity|
| 1.0 |D    |VS1  |
| 1.5 |E    |VS2  |
```

**That's it!** Just add carat, color, and clarity - everything else auto-fills.

---

## Full Template with All Columns

### Column by Column:

| Column | Field | Required | Default | Example |
|-------|-------|----------|---------|---------|
| A | Cts | ✅ YES | 1.0 | 1.5 |
| B | Color | ✅ YES | D | E |
| C | Purity | ✅ YES | VS1 | VS2 |
| D | Shape | optional | round | oval |
| E | Lab | optional | GIA | IGI |
| F | Cut | optional | EX | VG |
| G | Polish | optional | EX | VG |
| H | Symm | optional | EX | VG |
| I | PartyValue | optional | 0 | 5000 |
| J | MFGID | optional | (auto) | ABC123 |
| K | ReportNo | optional | (auto) | GIA12345 |
| L | CertificateUrl | optional | (empty) | https://... |
| M | ImageUrl | optional | (empty) | https://... |

---

## Quick Start - Just 3 Columns!

Create Excel with headers:

```
Cts     Color   Purity
1.00    D       VS1
1.50    E       VS2
2.00    F       SI1
```

Import it - rest is auto-generated!

---

## What Happens After Import:

| Field | Source |
|-------|--------|
| id | `diamond-1`, `diamond-2` (auto) |
| sku | MFGID or auto-generated |
| title | `Round 1.00 ct D VS1` (auto) |
| shape | from column D or default `round` |
| carat | from column A |
| color | from column B |
| clarity | from column C |
| price | from PartyValue |
| certificate | from column E |
| cut/polish/symm | from columns F/G/H |
| variantId | fetched from Shopify (auto) |
| compatibleSettingIds | calculated (auto) |
| publishedAt | current time (auto) |

**You're done!**