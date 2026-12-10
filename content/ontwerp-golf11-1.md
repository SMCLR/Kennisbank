---
id: ontwerp-camerasysteem-opslag-bandbreedte-berekenen
title: Camerabewakingssysteem ontwerpen: opslag en bandbreedte berekenen voor NVR en VMS
category: ontwerp
subcategory: capaciteit en dimensionering
description: Bereken met bitrate, codec en bewaartermijn de opslag en netwerkbandbreedte voor een IP-camerasysteem met NVR of VMS.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [IP-camera, NVR, VMS, ONVIF, RAID]
tags: [camerabewaking, nvr, vms, opslagberekening, bitrate]
wp: [P2-K1-W1, B1-K1-W2]
status: general
source: ONVIF | https://www.onvif.org/ | unverified | niet live gecontroleerd (2026-12)
source: Autoriteit Persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vooraf bepalen hoeveel opslag, schijven en netwerkcapaciteit een IP-camerasysteem nodig heeft, zodat de gevraagde bewaartermijn echt wordt gehaald.

## Uitgangspunten verzamelen

Leg per cameratype het aantal, de resolutie, fps, codec, opnameschema (continu of op beweging) en bewaartermijn vast. De bitrate bepaalt de opslag; resolutie, fps, codec en beeldinhoud bepalen samen de bitrate.

| Resolutie bij 15 fps | H.264 (richtwaarde) | H.265 (richtwaarde) |
|---|---|---|
| 1080p | 2-4 Mbit/s | 1-2 Mbit/s |
| 4 MP | 4-6 Mbit/s | 2-3 Mbit/s |
| 8 MP (4K) | 8-12 Mbit/s | 4-6 Mbit/s |

Dit zijn alleen startwaarden. Gebruik de rekentool van de fabrikant en meet een proefcamera, ook 's nachts: beeldruis verhoogt de bitrate. Controleer ook of camera en NVR/VMS dezelfde codec ondersteunen (bijvoorbeeld via ONVIF Profile T).

## Opslag berekenen

```text
GB per camera per dag = bitrate (Mbit/s) x 10,8 x opnamefractie
Totaal TB = GB per dag x aantal camera's x bewaardagen / 1000
```

De factor 10,8 is 86400 seconden / 8 / 1000. Opnamefractie is 1 bij continue opname.

Voorbeeld: 32 camera's, 4 Mbit/s, continu, 28 dagen:

- 4 x 10,8 = 43,2 GB per camera per dag
- 43,2 x 32 x 28 / 1000 = 38,7 TB
- Met 20% marge: 46,4 TB

Met RAID 6 en schijven van 16 TB is de netto capaciteit (n - 2) x 16 TB. Zes schijven geven 64 TB (ongeveer 58 TiB), exclusief bestandssysteem en hot spare. Vijf schijven (48 TB) laten vrijwel geen ruimte over.

## Bandbreedte berekenen

| Verkeer | Berekening | Resultaat |
|---|---|---|
| Camera's naar recorder | 32 x 4 Mbit/s | 128 Mbit/s |
| Schrijfsnelheid opslag | 128 / 8 | 16 MB/s |
| Livebeeld werkstation, substreams | 16 x 0,5 Mbit/s | 8 Mbit/s |
| Terugkijken, hoofdstreams | 4 x 4 Mbit/s | 16 Mbit/s |

Geef de recorder minimaal een gigabitpoort, controleer de maximale inkomende bandbreedte in de datasheet van de NVR of de VMS-server en zet camera's in een eigen VLAN. Reken bij PoE ook het vermogensbudget van de switch na.

## Privacy en bewaartermijn

Camerabeelden zijn persoonsgegevens. De Autoriteit Persoonsgegevens hanteert als richtlijn maximaal vier weken, tenzij er een incident is. Kies niet langer dan het doel vraagt en laat de recorder automatisch overschrijven.

## Controle achteraf

- Vergelijk na een week de werkelijke opslaggroei per camera met de berekening.
- Controleer of de oudste opname overeenkomt met de ingestelde bewaartermijn.
- Test terugkijken en exporteren terwijl alle camera's opnemen.
- Controleer op de recorder dat er geen frames of verbindingen wegvallen.

---
id: ontwerp-m365-licentiemix-per-gebruikersgroep
title: Microsoft 365-licentiemix ontwerpen per gebruikersgroep (Business Premium, E3, E5 en F3)
category: ontwerp
subcategory: licenties en kosten
description: Deel gebruikers in groepen in en kies per groep een Microsoft 365-licentie op basis van functies, beveiliging en kosten.
kind: procedure
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft 365, Entra ID, Intune, Microsoft Graph PowerShell]
tags: [licentiemix, business premium, e3, e5, f3]
wp: [P2-K1-W1, B1-K1-W2]
status: general
source: Microsoft Learn - Servicebeschrijvingen | https://learn.microsoft.com/en-us/office365/servicedescriptions/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet iedereen dezelfde licentie geven, maar per gebruikersgroep het pakket kiezen dat past bij werkwijze en risico, zonder te veel te betalen of beveiliging te missen.

## Stap 1: huidige situatie ophalen

```powershell
Connect-MgGraph -Scopes "Organization.Read.All","User.Read.All"
Get-MgSubscribedSku | Select-Object SkuPartNumber, ConsumedUnits,
    @{n='Gekocht';e={$_.PrepaidUnits.Enabled}}
Get-MgUser -All -Property DisplayName,Department,JobTitle,AssignedLicenses |
    Select-Object DisplayName, Department, JobTitle,
        @{n='AantalLicenties';e={$_.AssignedLicenses.Count}}
```

## Stap 2: pakketten vergelijken

| Pakket | Past bij | Kenmerken |
|---|---|---|
| Business Premium | Kantoorwerkers in het mkb | Maximaal 300 gebruikers; desktop-apps, Intune, Entra ID P1, Defender for Business |
| Microsoft 365 E3 | Grotere organisaties | Geen limiet van 300; desktop-apps, Intune, Entra ID P1, Windows Enterprise |
| Microsoft 365 E5 | Hoog risico of zware compliance | E3 plus onder meer Entra ID P2, uitgebreidere Defender- en Purview-functies, Power BI Pro |
| Microsoft 365 F3 | Frontline-medewerkers | Web- en mobiele apps, kleine mailbox en opslag, geen volledige desktop-apps |

De inhoud van pakketten verandert en Teams wordt in sommige varianten apart verkocht. Controleer dit in de actuele servicebeschrijving en offerte.

## Stap 3: groepen indelen

| Gebruikersgroep | Vragen | Voorstel |
|---|---|---|
| Kantoor | Eigen laptop, desktop-apps nodig? | Business Premium of E3 |
| IT-beheerders en directie | PIM of risicogebaseerde Conditional Access nodig? | E5, of een passende add-on |
| Winkel, productie, zorgvloer | Gedeeld apparaat, vooral rooster en chat? | F3 |
| Externen | Alleen samenwerken? | Gastaccount, licentievoorwaarden controleren |

Elke gebruiker die van een premiumfunctie profiteert, heeft daarvoor een licentie nodig. Een functie die technisch voor de hele tenant aanstaat, is niet automatisch voor iedereen gelicentieerd.

## Stap 4: kosten doorrekenen

```text
Jaarkosten = som per groep van (aantal gebruikers x maandprijs x 12) + add-ons
```

Gebruik de prijzen uit de offerte van je leverancier. Vergelijk minstens twee scenario's: iedereen hetzelfde pakket en een gemengde opzet. Neem beheerlast en verwachte groei mee.

## Stap 5: toewijzen via groepen

Maak per profiel een beveiligingsgroep en wijs in het Microsoft 365-beheercentrum de licentie aan de groep toe. Leg vast wie lid wordt bij indiensttreding, functiewijziging en vertrek.

## Controle achteraf

- Controleer op toewijzingsfouten bij groepslicenties.
- Test per profiel met een proefgebruiker of apps, mailbox en apparaatbeheer werken.
- Vergelijk elk kwartaal gekochte en verbruikte licenties met `Get-MgSubscribedSku`.
- Controleer vóór verlaging van een licentie of mailbox en OneDrive binnen de nieuwe limieten passen.
