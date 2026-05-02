# Diamond Import - Complete Field Reference

## Excel/CSV Columns (All 22 Fields)

| # | Column | Field | Required | Default | Example |
|---|--------|-------|----------|---------|---------|
| 1 | A | Cts | ✅ YES | - | 1.0 |
| 2 | B | Color | ✅ YES | - | D |
| 3 | C | Purity | ✅ YES | - | VS1 |
| 4 | D | Shape | ❌ NO | round | oval |
| 5 | E | GrowthType | ❌ NO | natural | lab-grown |
| 6 | F | Lab | ❌ NO | GIA | IGI |
| 7 | G | Cut | ❌ NO | EX | VG |
| 8 | H | Polish | ❌ NO | EX | VG |
| 9 | I | Symm | ❌ NO | EX | VG |
| 10 | J | Fls | ❌ NO | None | Faint |
| 11 | K | TablePer | ❌ NO | 0 | 61 |
| 12 | L | DepthPer | ❌ NO | 0 | 62 |
| 13 | M | Measurements | ❌ NO | - | 6.5x6.5x4.0 |
| 14 | N | PartyValue | ❌ NO | 0 | 5000 |
| 15 | O | PartyRate | ❌ NO | 0 | - |
| 16 | P | MFGID | ❌ NO | auto | SKU001 |
| 17 | Q | ReportNo | ❌ NO | auto | GIA12345 |
| 18 | R | StnStatus | ❌ NO | available | available/reserved |
| 19 | S | CertificateUrl | ❌ NO | - | https://... |
| 20 | T | ImageUrl | ❌ NO | - | https://... |
| 21 | U | Country | ❌ NO | - | India |
| 22 | V | Treatment_value | ❌ NO | - | - |

---

## Auto-Generated Fields (Not in Excel)

| Field | How Generated |
|-------|-------------|
| id | `diamond-{index+1}` |
| sku | From MFGID or auto-generated |
| title | `{Shape} {Cts} ct {Color} {Purity}` |
| variantId | Fetched from Shopify |
| compatibleSettingIds | Calculated from carat/shape |
| publishedAt | Current timestamp |
| publicationState | Based on StnStatus |

---

## Sample CSV (Complete)

```csv
Cts,Color,Purity,Shape,GrowthType,Lab,Cut,Polish,Symm,Fls,TablePer,DepthPer,Measurements,PartyValue,PartyRate,MFGID,ReportNo,StnStatus,CertificateUrl,ImageUrl,Country
1.0,D,VS1,round,natural,GIA,EX,EX,EX,None,61,62,6.5x6.5x4.0,5000,,R001,available,,India
1.5,E,VS2,oval,lab-grown,IGI,EX,VG,EX,Faint,58,65,8.0x6.0x4.0,6500,,O001,reserved,,USA
```

---

## Minimum Required (3 columns)

```csv
Cts,Color,Purity
1.0,D,VS1
1.5,E,VS2
```

---

## Valid Values

| Field | Options |
|-------|---------|
| Shape | round, oval, emerald, pear, cushion, princess |
| GrowthType | natural, lab-grown |
| Color | D, E, F, G, H, I, J, K... |
| Purity | IF, VVS1, VVS2, VS1, VS2, SI1, SI2... |
| Lab | GIA, IGI, AGS |
| Cut/Polish/Symm | EX, VG, GD |
| Fls | None, Faint, Medium, Strong |
| StnStatus | available, reserved |

---

## Import URL

Go to: `/apps/diamond-selector/vendors/diamonds` → Select CSV/XLSX → Import