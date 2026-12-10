---
id: sd-onedrive-known-folder-move-bureaublad
title: Bureaublad en Documenten verdwenen of dubbel na inschakelen OneDrive-back-up (KFM)
category: servicedesk
subcategory: OneDrive en SharePoint
description: Los situaties op waarin bestanden op het Bureaublad of in Documenten lijken te zijn verdwenen of dubbel staan na het activeren van OneDrive Known Folder Move (KFM).
kind: troubleshooting
platform: Windows 11 / Microsoft 365
difficulty: gemiddeld
tech: [OneDrive, Windows 11, Microsoft 365]
tags: [OneDrive, Known Folder Move, KFM, Bureaublad, Documenten, back-up, mappen omleiden, dubbele bestanden, Verkenner, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [onedrive-sync-servicedesk, servicedesk-onedrive-dubbele-bestanden-conflict-oplossen, servicedesk-onedrive-account-ontkoppelen-opnieuw-koppelen, sd-onedrive-files-on-demand-wolkje-vinkje]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer OneDrive-mapback-up (*Known Folder Move*, afgekort KFM) via Intune, GPO of door de gebruiker zelf wordt ingeschakeld, verplaatst Windows de standaardmappen **Bureaublad**, **Documenten** en **Afbeeldingen** van het lokale gebruikersprofiel (`%USERPROFILE%`) naar de OneDrive-map (`%OneDriveCommercial%`). Gebruikers schrikken vaak omdat snelkoppelingen dubbel op het bureaublad verschijnen of lokale bestanden spoorloos lijken. Met deze aanpak achterhaal je waar de bestanden staan en breng je de mapstructuur veilig terug in lijn.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Bestanden lijken verdwenen van het Bureaublad of uit Documenten | De maplocatie is omgeleid naar OneDrive, maar een deel van de bestanden staat nog in het lokale pad of synchroniseert nog | Controleer zowel `%USERPROFILE%\Desktop` als `%OneDriveCommercial%\Desktop` en de OneDrive-webomgeving |
| Dubbele snelkoppelingen (bijv. `-PCNAAM`) op het bureaublad | Gebruiker werkt op meerdere apparaten met KFM actief, waardoor beide bureaubladen zijn samengevoegd | Verwijder dubbele `.lnk`-snelkoppelingen en leg uit dat het bureaublad per account synchroniseert |
| Mapback-up stopt met een waarschuwing | Onondersteunde bestanden (zoals `.pst` of `.one`) of een te lang pad blokkeren de verplaatsing | Verplaats het blokkerende bestand buiten Documenten en start de back-up opnieuw |
| Oude lokale mappen zichtbaar naast OneDrive-mappen | KFM is tussentijds uitgeschakeld of OneDrive is ontkoppeld, waardoor een leeg lokaal bureaublad ontstond | Controleer de instelling **Back-up beheren** in OneDrive en koppel de mappen gecontroleerd terug |

## Stappenplan

1. Stel de gebruiker gerust: bestanden worden bij KFM vrijwel nooit direct verwijderd, maar staan meestal op een van de twee locaties (lokaal of in OneDrive) of in de OneDrive-prullenbak.
2. Klik op het OneDrive-wolkje in het systeemvak en controleer of OneDrive nog bezig is met het uploaden of downloaden van bestanden.
3. Controleer via PowerShell waar de huidige bekende mappen (`Desktop` en `Personal` voor Documenten) naar verwijzen en of er nog losse bestanden op het lokale pad staan.

```powershell safe
# Controleer de huidige mapomleiding van Bureaublad en Documenten
$shellFolders = Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders'
[PSCustomObject]@{
    Desktop   = $shellFolders.Desktop
    Documents = $shellFolders.Personal
    Pictures  = $shellFolders.'My Pictures'
}

# Vergelijk aantallen bestanden tussen lokaal profiel en OneDrive
Get-ChildItem "$env:USERPROFILE\Desktop" -ErrorAction SilentlyContinue | Measure-Object
Get-ChildItem "$env:OneDriveCommercial\Desktop" -ErrorAction SilentlyContinue | Measure-Object
```

4. Open **OneDrive-instellingen > Synchronisatie en back-up > Back-up beheren** en controleer welke mappen actief worden geback-upt.
5. Staan er nog bestanden in het lokale pad (`%USERPROFILE%\Desktop` of `%USERPROFILE%\Documents`) die niet zijn meegegaan? Verplaats deze handmatig naar de bijbehorende OneDrive-map (kies bij gelijke bestandsnamen pas voor overschrijven na controle van de wijzigingsdatum).
6. Zijn bestanden per ongeluk weggevallen bij het uitschakelen van KFM? Controleer in de browser op `OneDrive voor werk of school` de mappen **Bureaublad**, **Documenten** en de **Prullenbak**; schakel daarna KFM weer in als dat het bedrijfsbeleid is.
7. Bij dubbele bureaubladiconen op twee laptops: verwijder alleen de overtollige snelkoppelingen (`.lnk`) en controleer of de onderliggende bestanden op de gewenste plek blijven staan.

## Voorbeeld

```text output
Ticketnummer : M2612-0418
Melder       : J. Vermeer (Projectbeheer)
Symptoom     : Na herstart van laptop zijn alle mappen van het Bureaublad verdwenen en staan er 2 snelkoppelingen met '-LT042'.

Diagnose:
- HKCU User Shell Folders Desktop wijst naar: C:\Users\jvermeer\OneDrive - Bedrijf\Bureaublad
- OneDrive-status: 'Bezig met verwerken van 1.420 wijzigingen' (KFM is vannacht via Intune geactiveerd).
- In C:\Users\jvermeer\Desktop stonden nog 2 .pst-bestanden die KFM blokkeerden voor de map Documenten.

Actie:
1. Gebruiker laten zien dat de bureaubladbestanden veilig in OneDrive Web staan en bezig zijn terug te synchroniseren.
2. Oude .pst-bestanden verplaatst naar C:\LokaalArchief (buiten OneDrive) en KFM voor Documenten voltooid.
3. Dubbele snelkoppelingen met '-LT042' verwijderd.
```

## Veelvoorkomende fouten

- Direct OneDrive ontkoppelen of deïnstalleren bij paniek: hierdoor blijft het bureaublad leeg en verlies je het overzicht over wat al gesynchroniseerd was.
- Bestanden zonder datumcontrole overschrijven bij het samenvoegen van een lokale map en een OneDrive-map.
- Vergeten dat Outlook `.pst`-bestanden niet worden ondersteund in OneDrive en een KFM-migratie kunnen blokkeren.
- Denken dat KFM uitzetten de bestanden automatisch terugzet naar lokaal; Windows maakt dan juist een lege lokale map aan en laat de bestanden in OneDrive staan.

## Controle achteraf

- Open samen met de gebruiker **Bureaublad** en **Documenten** in Windows Verkenner en controleer of de recente werkbestanden zichtbaar en te openen zijn.
- Controleer in OneDrive of de status op **Uw bestanden zijn gesynchroniseerd** staat zonder rode kruisjes.
- Leg in het ticket vast welke mappen onder KFM vallen, of er lokale uitzonderingsbestanden zijn verplaatst en wanneer escalatie naar Werkplekbeheer (2e lijn) nodig is (bijvoorbeeld bij een afwijkende Intune-policy).

---
id: sd-onedrive-files-on-demand-wolkje-vinkje
title: OneDrive-statusiconen (blauw wolkje, groen vinkje, rood kruis) uitleggen en ruimte vrijmaken
category: servicedesk
subcategory: OneDrive en SharePoint
description: Leg de betekenis van OneDrive Files On-Demand statusiconen helder uit aan gebruikers en maak veilig lokale schijfruimte vrij op Windows-werkplekken.
kind: reference
platform: Windows 11 / Microsoft 365
difficulty: beginner
tech: [OneDrive, Windows Verkenner, Microsoft 365]
tags: [OneDrive, Files On-Demand, bestanden op aanvraag, blauw wolkje, groen vinkje, rood kruis, schijfruimte, opslag, Verkenner, statusiconen]
wp: [B1-K1-W1, B1-K1-W2]
related: [onedrive-sync-servicedesk, servicedesk-onedrive-opslagquotum-vol-opschonen-hulp, sd-onedrive-known-folder-move-bureaublad, sd-onedrive-sync-gepauzeerd-meter-netwerk]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Bestanden op aanvraag** (*Files On-Demand*) in OneDrive zien gebruikers al hun cloudbestanden in Windows Verkenner zonder dat elk bestand lokale schijfruimte inneemt. Op de servicedesk komen regelmatig vragen binnen over wat de icoontjes in de kolom **Status** betekenen, of meldingen van een bijna volle C-schijf terwijl alles "in de cloud" zou staan. Met dit naslagwerk leg je de iconen uit en maak je veilig schijfruimte vrij zonder bestanden te verwijderen.

## Betekenis van de OneDrive-statusiconen

| Statusicoon | Betekenis | Lokale schijfruimte | Actie bij problemen |
| --- | --- | --- | --- |
| Blauw wolkje (omlijnd) | Alleen online beschikbaar | Geen lokale ruimte (alleen metadata) | Internetverbinding nodig om het bestand te openen |
| Wit cirkeltje met groen vinkje | Lokaal beschikbaar op dit apparaat | Neemt schijfruimte in; Windows kan dit later weer vrijmaken | Rechtsklik > **Ruimte vrijmaken** om terug te zetten naar wolkje |
| Volledig groen cirkeltje met wit vinkje | Altijd op dit apparaat bewaren | Neemt blijvend schijfruimte in (ook offline beschikbaar) | Zet uit bij grote mappen als de C-schijf vol raakt |
| Blauwe draaiende pijltjes | Synchronisatie is actief | Tijdelijk in verwerking | Wacht tot upload/download klaar is; sluit open bestanden |
| Rood cirkeltje met wit kruis | Synchronisatiefout of conflict | Bestand is mogelijk niet up-to-date in de cloud | Klik op het OneDrive-icoon in het systeemvak en lees de foutmelding |
| Grijs kruisje of hangslotje | Alleen-lezen map of geblokkeerde sync | Afhankelijk van status | Controleer SharePoint-rechten of verplichte metadatavelden |

## Stappenplan

1. Controleer eerst of **Bestanden op aanvraag** is ingeschakeld: klik op het OneDrive-wolkje in het systeemvak > **Instellingen** > **Synchronisatie en back-up** > **Geavanceerde instellingen** > **Bestanden op aanvraag**.
2. Bekijk via PowerShell hoeveel vrije ruimte nog over is op de C-schijf en hoe groot de lokale OneDrive-map op schijf is.

```powershell safe
# Controleer vrije ruimte op C:
Get-PSDrive C | Select-Object Name,
    @{Name='GebruiktGB';Expression={[math]::Round($_.Used/1GB,2)}},
    @{Name='VrijGB';Expression={[math]::Round($_.Free/1GB,2)}}

# Controleer grote mappen binnen OneDrive (lokale bestandsgrootte)
Get-ChildItem "$env:OneDriveCommercial" -Directory -ErrorAction SilentlyContinue |
    Select-Object Name, FullName
```

3. Open Windows Verkenner en ga naar de OneDrive-map van de gebruiker of een gesynchroniseerde SharePoint-bibliotheek.
4. Zoek mappen met een volledig groen vinkje of veel grote bestanden (zoals video's, exports of oude projectmappen) die niet offline nodig zijn.
5. Klik met de rechtermuisknop op de map of het bestand en kies **Ruimte vrijmaken**. Het bestand blijft zichtbaar in Verkenner en veilig in OneDrive, maar het icoon verandert naar het blauwe wolkje.
6. Heeft een gebruiker een map nodig tijdens een treinreis of klantbezoek zonder wifi? Klik met de rechtermuisknop op die specifieke map en kies **Altijd op dit apparaat bewaren**.
7. Ziet de gebruiker een rood kruis? Klik op het OneDrive-wolkje in het systeemvak om te zien welk bestand een ongeldig teken, conflict of machtigingsprobleem heeft en los dat eerst op voordat je ruimte vrijmaakt.

## Voorbeeld

```text output
Ticketnummer : M2612-0425
Melder       : M. de Vries (Marketing)
Symptoom     : Windows meldt 'Onvoldoende schijfruimte op C:' (nog 2,1 GB vrij).

Diagnose:
- Map 'SharePoint - Campagnevideo's' stond op 'Altijd op dit apparaat bewaren' (volledig groen vinkje).
- Lokale schijfinname van deze map: 64,8 GB.
- Files On-Demand was wel actief, maar handmatig vastgezet op deze projectmap.

Actie:
1. Met gebruiker 'Ruimte vrijmaken' gekozen op de map 'Campagnevideo's'.
2. Binnen 2 minuten veranderde het icoon naar het blauwe wolkje.
3. Vrije schijfruimte op C: steeg van 2,1 GB naar 66,9 GB.
4. Korte uitleg gegeven over wolkje vs. groen vinkje zodat gebruiker niet per ongeluk bestanden verwijdert.
```

## Veelvoorkomende fouten

- Gebruikers bestanden laten verwijderen in Verkenner om schijfruimte vrij te maken: daardoor wordt het bestand ook in de cloud (en bij collega's in SharePoint) verwijderd.
- **Ruimte vrijmaken** uitvoeren op een map met een rood kruis of nog niet geüploade wijzigingen, waardoor een sync-conflict ontstaat.
- Geen onderscheid maken tussen **Bestanden op aanvraag** (lokaal schijfbeheer) en het **OneDrive-opslagquotum** (cloudopslag van 1 TB).
- De hele SharePoint-bibliotheek op **Altijd op dit apparaat bewaren** zetten op een laptop met een 256 GB SSD.

## Controle achteraf

- Controleer via Verkenner of `Get-PSDrive C` of de vrije schijfruimte daadwerkelijk is toegenomen.
- Laat de gebruiker één bestand met een blauw wolkje openen om te laten zien dat het direct weer wordt gedownload en werkt.
- Noteer in het ticket hoeveel ruimte is vrijgemaakt en stuur zo nodig de interne gebruikershandleiding voor OneDrive-iconen mee.

---
id: sd-onedrive-sync-gepauzeerd-meter-netwerk
title: OneDrive pauzeert synchronisatie automatisch door batterijbesparing of verbinding met datalimiet
category: servicedesk
subcategory: OneDrive en SharePoint
description: Verhelp het probleem waarbij OneDrive niet synchroniseert doordat Windows de netwerkverbinding als datalimiet ziet of batterijbesparing actief is.
kind: troubleshooting
platform: Windows 11 / Microsoft 365
difficulty: beginner
tech: [OneDrive, Windows 11, Netwerkinstellingen]
tags: [OneDrive, synchronisatie gepauzeerd, datalimiet, metered connection, batterijbesparing, hotspot, wifi, sync, Windows 11, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [onedrive-sync-servicedesk, servicedesk-onedrive-account-ontkoppelen-opnieuw-koppelen, sd-onedrive-files-on-demand-wolkje-vinkje, servicedesk-sharepoint-verkenner-sync-vastgelopen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers die onderweg of thuis werken melden vaak dat nieuwe documenten niet zichtbaar zijn voor collega's of dat het OneDrive-icoon een pauzesymbool toont. Een veelvoorkomende maar snel over het hoofd geziene oorzaak is dat OneDrive de synchronisatie automatisch pauzeert wanneer Windows **Batterijbesparing** inschakelt of de wifi-/4G-verbinding markeert als **Verbinding met datalimiet** (*Metered connection*). Met dit stappenplan herken en verhelp je dit binnen enkele minuten.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| OneDrive-icoon toont pauzestreepjes met melding over netwerk | De huidige wifi-verbinding staat in Windows ingesteld als **Verbinding met datalimiet** | Schakel **Verbinding met datalimiet** uit voor het thuis- of kantoornetwerk |
| Synchronisatie pauzeert zodra de laptop van de lader gaat | Windows **Batterijbesparing** (Energiebesparing) is actief en OneDrive pauzeert automatisch | Sluit de lader aan of schakel de pauzeeroptie in OneDrive-instellingen uit |
| Sync blijft gepauzeerd ondanks wifi zonder datalimiet | De gebruiker heeft OneDrive eerder handmatig gepauzeerd (2, 8 of 24 uur) | Klik op het OneDrive-icoon en kies **Synchronisatie hervatten** |
| Sync is erg traag maar niet volledig gepauzeerd | Upload- of downloadsnelheid is beperkt in OneDrive-netwerkinstellingen | Controleer **Instellingen > Synchronisatie en back-up > Geavanceerde instellingen > Downloadsnelheid/Uploadsnelheid beperken** |

## Stappenplan

1. Klik links op het OneDrive-wolkje in het systeemvak rechtsonder en lees de exacte statusmelding bovenin het paneel (bijvoorbeeld *"Synchronisatie is gepauzeerd - Verbinding met datalimiet"* of *"Batterijbesparing is ingeschakeld"*).
2. Controleer via PowerShell of de actieve verbinding een datalimiet heeft en wat de huidige batterijstatus is.

```powershell safe
# Controleer het huidige wifi-profiel en de datalimiet-instelling
netsh wlan show profiles
# Vervang 'WIFI-NAAM' door het actieve wifi-profiel uit de lijst hierboven:
netsh wlan show profile name="WIFI-NAAM" | Select-String -Pattern "Kosten|Cost"

# Controleer de batterijstatus (BatteryStatus 2 = aangesloten op netstroom)
Get-CimInstance Win32_Battery | Select-Object EstimatedChargeRemaining, BatteryStatus
```

3. Als de gebruiker op kantoor- of thuiswifi zit (geen mobiele hotspot met krappe databundel): open **Windows-instellingen > Netwerk en internet > Wi-Fi > [Netwerknaam] eigenschappen** en zet **Verbinding met datalimiet** op **Uit**.
4. Als de laptop op batterij draait: open **Windows-instellingen > Systeem > Energie en accu** en controleer of **Energiebesparing** actief is.
5. Open in OneDrive **Instellingen (tandwiel) > Synchronisatie en back-up** en controleer de schakelaars:
   - **Synchronisatie automatisch pauzeren wanneer dit apparaat zich in de batterijbesparingsmodus bevindt**
   - **Synchronisatie automatisch pauzeren wanneer dit apparaat is verbonden met een netwerk met datalimiet**
6. Klik in het OneDrive-venster op **Synchronisatie hervatten** (of **Nu hervatten**) en controleer of de wachtrij direct begint te verwerken.
7. Werkt de gebruiker bewust via een telefoonhotspot met een kleine databundel? Laat de datalimiet dan aanstaan en hervat de synchronisatie eenmalig kort voor het benodigde bestand.

## Voorbeeld

```text output
Ticketnummer : M2612-0431
Melder       : L. Bos (Accountmanagement)
Symptoom     : Gewijzigde offerte in OneDrive komt niet door bij collega op kantoor; wolkje heeft pauzesymbool.

Diagnose:
- Status in OneDrive: 'Synchronisatie is gepauzeerd omdat u verbonden bent met een verbinding met datalimiet'.
- Gebruiker zat op thuiswifi, maar had Windows eerder op 'Verbinding met datalimiet' gezet tijdens het gebruik van een 4G-dongel.

Actie:
1. In Windows-instellingen > Wi-Fi > eigenschappen van het thuisnetwerk 'Verbinding met datalimiet' uitgeschakeld.
2. In OneDrive op 'Synchronisatie hervatten' geklikt.
3. 14 wachtende wijzigingen werden binnen 30 seconden geüpload.
```

## Veelvoorkomende fouten

- OneDrive direct opnieuw instellen (`%localappdata%\Microsoft\OneDrive\onedrive.exe /reset`) terwijl het simpelweg om een gepauzeerde sync gaat.
- De optie **Verbinding met datalimiet** blind uitschakelen op een mobiele hotspot zonder te vragen of de gebruiker een beperkte databundel heeft.
- Vergeten de snelheidsbeperking (*Limit download/upload rate*) te controleren als een gebruiker klaagt dat grote bestanden uren blijven hangen.
- Niet controleren of de melding ook op een ander netwerk optreedt (bijvoorbeeld wanneer een bedrijfsbeleid via Intune netwerkkosten afdwingt).

## Controle achteraf

- Controleer of het pauzesymbool van het OneDrive-icoon is verdwenen en de melding **Uw bestanden zijn gesynchroniseerd** verschijnt.
- Vraag de gebruiker of een collega (of via OneDrive Web) ziet dat het laatst gewijzigde bestand nu de actuele tijdstempel heeft.
- Leg in het ticket vast welke instelling de pauze veroorzaakte (datalimiet, batterijbesparing of handmatige pauze) zodat bij herhaling direct duidelijk is wat de oorzaak was.

---
id: sd-sharepoint-snelkoppeling-vs-synchroniseren
title: Verschil tussen 'Snelkoppeling aan Mijn bestanden toevoegen' en 'Synchroniseren' in SharePoint
category: servicedesk
subcategory: OneDrive en SharePoint
description: Adviseer gebruikers en servicedeskmedewerkers wanneer je kiest voor een OneDrive-snelkoppeling of voor Synchroniseren in SharePoint, en los conflicten tussen beide op.
kind: concept
platform: Microsoft 365
difficulty: gemiddeld
tech: [SharePoint Online, OneDrive, Windows Verkenner]
tags: [SharePoint, OneDrive, Snelkoppeling aan Mijn bestanden toevoegen, Synchroniseren, Verkenner, bibliotheek, sync-conflict, Microsoft 365, advies]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-sharepoint-verkenner-sync-vastgelopen, onedrive-sync-servicedesk, sd-onedrive-files-on-demand-wolkje-vinkje, sd-sharepoint-map-verplaatsen-rechten-behouden]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een SharePoint-documentbibliotheek staan bovenin twee knoppen naast elkaar die erg op elkaar lijken: **Snelkoppeling aan Mijn bestanden toevoegen** (*Add shortcut to My files*) en **Synchroniseren** (*Sync*). Veel gebruikers klikken op allebei of kiezen de verkeerde optie, wat leidt tot dubbele mappen, foutmeldingen of haperende synchronisatie. Dit artikel legt het verschil uit en helpt je om de juiste keuze te adviseren en dubbele koppelingen netjes op te ruimen.

## Vergelijking: Snelkoppeling versus Synchroniseren

| Kenmerk | Snelkoppeling aan Mijn bestanden toevoegen | Synchroniseren |
| --- | --- | --- |
| Waar verschijnt de map? | In **OneDrive > Mijn bestanden** (met kettingicoontje), op alle apparaten en in OneDrive Web/mobiel | Alleen lokaal in Windows Verkenner onder het bedrijfsgebouw-icoon (*Organisatienaam*) |
| Overdraagbaar naar nieuwe laptop? | Ja, verhuist automatisch mee met het OneDrive-account | Nee, moet op elke nieuwe computer opnieuw worden gekoppeld |
| Geschikt voor | Specifieke mappen of kleine tot middelgrote bibliotheken die je op meerdere apparaten gebruikt | Alleen gebruiken als de organisatie dit voorschrijft of bij specifieke lokale werkstromen |
| Risico bij verwijderen | Kies altijd **Snelkoppeling verwijderen** (niet de bestanden in de map verwijderen!) | Eerst **Synchronisatie stoppen** in OneDrive-instellingen, nooit zomaar de map leeggooien |
| Combineren op dezelfde map? | Nee — niet combineren met Synchroniseren van dezelfde bibliotheek | Nee — geeft foutmelding of dubbele sync-paden |

## Stappenplan

1. Vraag eerst uit hoe de gebruiker werkt: werkt iemand op meerdere apparaten (laptop, mobiel, web) en gaat het om enkele afdelingsmappen? Adviseer dan **Snelkoppeling aan Mijn bestanden toevoegen** (Microsofts aanbevolen methode).
2. Bevat de bibliotheek honderdduizenden bestanden (richtlijn: meer dan 100.000 bestanden per bibliotheek of 300.000 totaal in OneDrive)? Adviseer dan om **geen** volledige bibliotheek te synchroniseren, maar alleen een specifieke submap als snelkoppeling toe te voegen of in de browser/Teams te werken.
3. Heeft de gebruiker foutmelding *"Kan deze map niet synchroniseren omdat er al een snelkoppeling bestaat"* (of andersom)? Controleer dan welke koppelingen actief zijn in OneDrive-instellingen onder **Account**.
4. Ruim dubbele koppelingen op via deze veilige volgorde:
   - Om een **Synchroniseren**-koppeling te verwijderen: open OneDrive-instellingen > **Account** > klik naast de SharePoint-bibliotheek op **Synchronisatie stoppen**.
   - Om een **Snelkoppeling** te verwijderen: ga naar `OneDrive > Mijn bestanden`, klik op de drie puntjes naast de map met het kettingicoon en kies **Verwijderen** (*Remove shortcut*).
5. Controleer via PowerShell welke lokale SharePoint- en OneDrive-mappen op de werkplek aanwezig zijn als de gebruiker het overzicht kwijt is.

```powershell safe
# Toon OneDrive- en gesynchroniseerde SharePoint-mappen in het gebruikersprofiel
Get-ChildItem "$env:USERPROFILE" -Directory |
    Where-Object { $_.Name -like "*OneDrive*" -or $_.Name -like "*SharePoint*" } |
    Select-Object Name, FullName, LastWriteTime
```

6. Leg de gebruiker uit dat een snelkoppeling met een kettingicoon een *verwijzing* is: de map zelf verwijderen via **Verwijderen** (snelkoppeling weghalen) verwijdert de bestanden in SharePoint niet, maar bestanden *binnenin* de map verwijderen wél.

## Voorbeeld

```text output
Ticketnummer : M2612-0440
Melder       : P. Janssen (HR)
Symptoom     : Kan HR-bibliotheek niet synchroniseren; melding dat er al een snelkoppeling aanwezig is.

Diagnose:
- Gebruiker had eerder de submap 'Werving 2026' via 'Snelkoppeling aan Mijn bestanden toevoegen' gekoppeld.
- Daarna geprobeerd de bovenliggende SharePoint-bibliotheek 'HR Documenten' te synchroniseren.
- OneDrive blokkeert terecht het dubbel synchroniseren van dezelfde boomstructuur.

Actie:
1. Met gebruiker afgestemd dat zij ook op haar iPad bij de documenten wil kunnen.
2. Gekozen voor alleen snelkoppelingen (bovenliggende map gekoppeld na weghalen van de losse submappen).
3. Verduidelijkt dat de map nu onder 'OneDrive - Bedrijf' staat en niet meer onder het losse gebouwicoon.
```

## Veelvoorkomende fouten

- Gebruikers in Verkenner de inhoud van een gesynchroniseerde SharePoint-map laten weggooien om de koppeling op te ruimen — daarmee verwijder je de echte bestanden voor de hele afdeling.
- Zowel **Synchroniseren** als **Snelkoppeling toevoegen** gebruiken op een bovenliggende map en een submap binnen dezelfde bibliotheek.
- Complete archiefbibliotheken met honderdduizenden bestanden synchroniseren, waardoor OneDrive continu traag blijft of vastloopt.
- Niet uitleggen dat een snelkoppeling óók in **OneDrive Web** en **Microsoft Teams > OneDrive** zichtbaar is, waardoor gebruikers blijven zoeken onder het oude SharePoint-icoon.

## Controle achteraf

- Controleer samen met de gebruiker dat de gewenste map op één duidelijke plek in Windows Verkenner staat en probleemloos opent.
- Controleer in OneDrive-instellingen > **Account** dat er geen rode foutmeldingen of dubbele bibliotheekvermeldingen meer staan.
- Leg in het ticket vast voor welke methode gekozen is en of er een groottebeperking speelde, zodat collega's bij vervolgvragen dezelfde lijn aanhouden.

---
id: sd-sharepoint-extern-delen-link-verlopen
title: Externe ontvanger kan gedeelde SharePoint-link niet openen (verificatiecode, verlopen link, verkeerd account)
category: servicedesk
subcategory: OneDrive en SharePoint
description: Los toegangsproblemen op wanneer een externe relatie een gedeelde SharePoint- of OneDrive-link niet kan openen door een verlopen koppeling, verificatiecode of verkeerd Microsoft-account.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [SharePoint Online, OneDrive, Microsoft Entra ID]
tags: [SharePoint, extern delen, deelkoppeling, verificatiecode, OTP, verlopen link, gastgebruiker, verkeerd account, toegang geweigerd, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-sharepoint-machtigingen-overerving-verbroken, toegang-geweigerd-rechten-diagnosepad, sd-sharepoint-map-verplaatsen-rechten-behouden, servicedesk-sharepoint-prullenbak-tweede-fase-herstel]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers delen regelmatig documenten of projectmappen vanuit SharePoint of OneDrive met externe klanten, leveranciers of partners. Wanneer de externe ontvanger meldt dat de link niet werkt, ligt de oorzaak vaak bij een verkeerd ingelogd Microsoft-account in de browser, een verlopen deelkoppeling, een eenmalige verificatiecode die in de spam belandt, of een tenantbeleid dat extern delen beperkt. Met dit stappenplan stel je snel de juiste diagnose zonder onnodig ruime deellinks aan te maken.

## Diagnose en oorzaken

| Symptoom bij externe ontvanger | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding *"U hebt geen toegang"* of *"Uw account is niet gevonden in de directory"* | De browser logt automatisch in met een ander (privé- of zakelijk) Microsoft-account dan het uitgenodigde e-mailadres | Laat de ontvanger de link openen in een **InPrivate / Incognito**-venster |
| Melding *"Deze koppeling is verlopen"* of *"Verwijderd"* | De vervaldatum van de deelkoppeling is verstreken of het bestand is verplaatst/verwijderd | Controleer **Toegang beheren** en maak een nieuwe link aan voor specifieke personen |
| Ontvanger krijgt geen 8-cijferige verificatiecode (OTP) | De e-mail van Microsoft zit in Ongewenste e-mail/quarantaine of de ontvanger typte een alias in plaats van het uitgenodigde adres | Laat spam/quarantaine controleren en verifieer het exacte e-mailadres in de uitnodiging |
| Interne medewerker kan optie *"Iedereen"* of *"Specifieke personen (extern)"* niet kiezen | Extern delen staat uit voor deze SharePoint-site of het domein van de ontvanger staat niet op de toegestane lijst | Controleer het sitebeleid of escaleer naar 2e lijn / SharePoint-beheerder |

## Stappenplan

1. Vraag de interne medewerker om de **exacte foutmelding** (liefst een schermafbeelding) van de externe ontvanger en het **exacte e-mailadres** waarmee het bestand is gedeeld.
2. Controleer samen met de interne medewerker in SharePoint of OneDrive de instellingen van het bestand of de map: klik op de drie puntjes (`...`) > **Toegang beheren** > tabblad **Koppelingen**.
3. Controleer bij de koppeling:
   - Staat het juiste e-mailadres van de externe ontvanger onder de koppeling? (Let op schrijffouten en aliassen zoals `voornaam@` versus `v.achternaam@`.)
   - Is er een vervaldatum ingesteld die inmiddels is verstreken?
   - Is de koppeling doorgestuurd naar een collega van de ontvanger? Een koppeling voor **Specifieke personen** werkt uitsluitend voor de oorspronkelijk opgegeven adressen.
4. Adviseer de externe ontvanger via de interne medewerker om de link te openen in een **InPrivate-** (Edge) of **Incognitovenster** (Chrome) en daar exact het uitgenodigde e-mailadres in te voeren.
5. Vraag de ontvanger bij een eenmalige verificatiecode om ook de map **Ongewenste e-mail** te controleren en de code binnen 15 minuten in te voeren (na opnieuw aanvragen vervalt de vorige code).
6. Gebruik onderstaande checklist om de gegevens compleet te verzamelen wanneer het probleem niet bij de ontvanger ligt maar bij het externe deelbeleid of een vastgelopen gastaccount (Entra B2B).

```text safe
=== ESCALATIECHECKLIST EXTERN DELEN SHAREPOINT (NAAR 2E LIJN) ===
1. URL van SharePoint-site / map      : [https://bedrijf.sharepoint.com/sites/...]
2. Uitgenodigd extern e-mailadres     : [naam@externbedrijf.nl]
3. Type deelkoppeling                 : [Specifieke personen / Alleen lezen / Bewerken]
4. Exacte foutmelding ontvanger       : [Tekst of bijgevoegde schermafbeelding]
5. Getest in InPrivate/Incognito?     : [Ja / Nee]
6. Zichtbaar in Toegang beheren?      : [Ja, actief / Verlopen / Niet aanwezig]
```

7. Werkt de link nog steeds niet terwijl het adres klopt en de link actief is? Laat de 2e lijn controleren of het domein geblokkeerd is in SharePoint Admin Center of of het bestaande gastaccount in Microsoft Entra ID opnieuw uitgenodigd moet worden.

## Voorbeeld

```text output
Ticketnummer : M2612-0447
Melder       : R. Bakker (Inkoop)
Symptoom     : Externe leverancier krijgt 'Uw account is niet gevonden in de directory' bij openen aanbestedingsmap.

Diagnose:
- Map was gedeeld met 'info@leverancier.nl' via 'Specifieke personen'.
- De contactpersoon opende de link in Edge, waar zij al was ingelogd met haar eigen zakelijke account 'a.smit@leverancier.nl'.

Actie:
1. Oude deellink voor 'info@leverancier.nl' ingetrokken (gedeelde mailbox is niet geschikt voor persoonlijke verificatie).
2. Nieuwe koppeling voor 'Specifieke personen' aangemaakt op naam van 'a.smit@leverancier.nl'.
3. Leverancier opende de nieuwe link in een InPrivate-venster en had direct toegang.
```

## Veelvoorkomende fouten

- Uit frustratie een anonieme link (**Iedereen met de koppeling**) aanmaken voor vertrouwelijke documenten in plaats van het accountprobleem op te lossen.
- Bestanden delen met een gedeelde mailbox (zoals `info@` of `administratie@`) waardoor meerdere mensen verificatiecodes door elkaar heen aanvragen.
- Vergeten dat het hernoemen of verplaatsen van een bestand naar een andere SharePoint-site bestaande deelkoppelingen verbreekt.
- Een verouderde deelkoppeling laten staan nadat een nieuwe is aangemaakt, waardoor het rechtenbeheer onoverzichtelijk wordt.

## Controle achteraf

- Laat de interne medewerker bevestigen dat de externe ontvanger het document daadwerkelijk kan openen (en alleen kan bewerken als dat de bedoeling is).
- Controleer in **Toegang beheren** of eventuele testkoppelingen of foutieve adressen weer zijn verwijderd.
- Noteer in het ticket de oorzaak (bijvoorbeeld verkeerd browseraccount of verlopen link) zodat bij herhaling snel kan worden gehandeld.

---
id: sd-sharepoint-map-verplaatsen-rechten-behouden
title: Bestanden verplaatsen versus kopiëren in SharePoint: effect op versiegeschiedenis en deelkoppelingen
category: servicedesk
subcategory: OneDrive en SharePoint
description: Voorkom verlies van versiegeschiedenis, metadata en deelkoppelingen door gebruikers correct te begeleiden bij het verplaatsen of kopiëren van bestanden in SharePoint.
kind: procedure
platform: Microsoft 365
difficulty: gemiddeld
tech: [SharePoint Online, OneDrive, Microsoft 365]
tags: [SharePoint, verplaatsen, kopiëren, versiegeschiedenis, deelkoppelingen, rechten, metadata, bibliotheek, bestandsbeheer, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [sharepoint-versiegeschiedenis-bestand-terugzetten, servicedesk-sharepoint-machtigingen-overerving-verbroken, sd-sharepoint-extern-delen-link-verlopen, sd-sharepoint-snelkoppeling-vs-synchroniseren]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer afdelingen hun mappenstructuur herindelen of een project verhuist naar een andere SharePoint-site, ontstaat vaak verwarring tussen **Verplaatsen naar** (*Move to*), **Kopiëren naar** (*Copy to*) en knippen/plakken in Windows Verkenner. De gekozen methode bepaalt of versiegeschiedenis, unieke machtigingen en bestaande deelkoppelingen behouden blijven. Met deze procedure voorkom je dat belangrijke historie of links ongemerkt verdwijnen.

## Effect van verplaatsen versus kopiëren

| Actie | Versiegeschiedenis | Bestaande deelkoppelingen | Machtigingen na actie |
| --- | --- | --- | --- |
| **Verplaatsen naar** binnen dezelfde SharePoint-site (via web) | Blijft volledig behouden | Blijven meestal werken (mits zelfde site) | Neemt rechten van de doelmap over (unieke rechten worden doorgaans gereset) |
| **Verplaatsen naar** een andere SharePoint-site (via web) | Blijft behouden | Verbroken — oude links werken niet meer | Neemt rechten van de nieuwe doelsite/doelmap over |
| **Kopiëren naar** (via web) | Alleen de nieuwste versie wordt gekopieerd (historie start op 1.0) | Niet meegekopieerd | Neemt rechten van de doelmap over |
| Knippen/plakken of slepen via Windows Verkenner tussen twee sites | Kan verloren gaan (wordt behandeld als nieuw uploadbestand) | Verbroken | Neemt rechten van de doelmap over; grote kans op sync-fouten |

## Stappenplan

1. Vraag vooraf uit wat er precies moet gebeuren: hoeveel bestanden/GB gaat het om, is de doellocatie binnen dezelfde SharePoint-site of een andere site, en moeten versiegeschiedenis of bestaande deelkoppelingen behouden blijven?
2. Adviseer bij reorganisaties om altijd de webinterface van **SharePoint Online** te gebruiken in plaats van Windows Verkenner (vooral bij grote mappen of site-overstijgende verplaatsingen).
3. Controleer vóór het verplaatsen of er bestanden openstaan bij collega's of uitgecheckt zijn; uitgecheckte bestanden blokkeren de verplaatsing.
4. Voer de verplaatsing of kopie uit in SharePoint Web:
   - Selecteer de gewenste bestanden of map.
   - Klik in de bovenbalk op **Verplaatsen naar** (om historie te behouden en geen duplicaten achter te laten) of **Kopiëren naar** (als het origineel intact moet blijven).
   - Kies de doelsite en doelmap en klik op **Hierheen verplaatsen** of **Hierheen kopiëren**.
5. Gebruik onderstaande voorbereidingschecklist bij grotere afdelingsverhuizingen (meer dan enkele honderden bestanden of met gevoelige rechten).

```text safe
=== CHECKLIST MAP VERPLAATSEN IN SHAREPOINT ===
1. Bronlocatie (site + map)        : [URL bron]
2. Doellocatie (site + map)        : [URL doel]
3. Omvang (aantal items / GB)      : [Bijv. 350 bestanden / 2,4 GB]
4. Versiegeschiedenis vereist?     : [Ja -> gebruik 'Verplaatsen naar' in web]
5. Bestaande externe deellinks?    : [Ja -> inventariseer eerst via 'Toegang beheren']
6. Doelmaprechten gecontroleerd?   : [Ja -> geen onbedoelde leesrechten voor bredere groep]
7. Actieve gebruikers gewaarschuwd?: [Ja -> bestanden sluiten tijdens verplaatsing]
```

6. Controleer na het verplaatsen de machtigingen op de doelmap via **Toegang beheren**, zodat gevoelige documenten niet onbedoeld zichtbaar zijn geworden voor iedereen met toegang tot de doelbibliotheek.
7. Bij zeer grote verplaatsingen (tienduizenden bestanden of tientallen gigabytes): voer dit niet handmatig uit via de browser, maar escaleer naar de 2e lijn voor een gecontroleerde migratie buiten werktijd.

## Voorbeeld

```text output
Ticketnummer : M2612-0452
Melder       : K. Peters (Juridische Zaken)
Symptoom     : Na slepen van map 'Contracten 2025' via Verkenner naar archiefsite is alle versiegeschiedenis verdwenen.

Diagnose:
- Gebruiker had de map via gesynchroniseerde Verkenner-mappen van site A naar site B geknipt en geplakt.
- OneDrive behandelde dit als nieuwe uploads op site B (versie 1.0) en verwijderde de originelen naar de prullenbak van site A.

Actie:
1. Oorspronkelijke map met volledige versiegeschiedenis hersteld vanuit de SharePoint-prullenbak van site A.
2. Nieuwe kopie op site B verwijderd om verwarring te voorkomen.
3. Map vervolgens via SharePoint Web met 'Verplaatsen naar' verhuisd naar site B; alle versies (1.0 t/m 14.0) bleven behouden.
```

## Veelvoorkomende fouten

- Grote mappen tussen twee SharePoint-sites slepen in Windows Verkenner, wat leidt tot verlies van versiegeschiedenis en vastlopende OneDrive-synchronisatie.
- Aannemen dat unieke rechten van een submap automatisch meeverhuizen naar een andere site: op de doellocatie gelden de rechten van de doelmap.
- Vergeten dat deelkoppelingen die naar externe partners zijn gestuurd niet meer werken na een verplaatsing naar een andere SharePoint-site.
- **Kopiëren naar** gebruiken en daarna het origineel verwijderen terwijl de afdeling de versiegeschiedenis voor auditdoeleinden moest bewaren.

## Controle achteraf

- Open na het verplaatsen een steekproef van 2 tot 3 bestanden op de doellocatie en controleer via **Versiegeschiedenis** of de eerdere versies aanwezig zijn.
- Controleer via **Toegang beheren** of alleen de juiste groepen toegang hebben tot de verplaatste map.
- Informeer de melder of bestaande deelkoppelingen opnieuw gedeeld moeten worden en sluit het ticket af met een korte samenvatting.

---
id: sd-fileserver-bestand-in-gebruik-vergrendeld
title: Melding 'Bestand is geopend door een andere gebruiker' oplossen op fileserver of SharePoint
category: servicedesk
subcategory: Windows 11 en werkplek
description: Achterhaal en verhelp bestandsvergrendelingen op een Windows-fileserver of in SharePoint wanneer een gebruiker een document alleen als alleen-lezen kan openen.
kind: troubleshooting
platform: Windows 10/11 / Microsoft 365
difficulty: gemiddeld
tech: [Windows Fileserver, SMB, SharePoint Online, Microsoft Office]
tags: [bestand in gebruik, vergrendeld, alleen-lezen, SMB, fileserver, Open Files, SharePoint, uitgecheckt, Office, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-fileserver-vorige-versies-shadow-copy, toegang-geweigerd-rechten-diagnosepad, sharepoint-versiegeschiedenis-bestand-terugzetten, servicedesk-onedrive-dubbele-bestanden-conflict-oplossen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een van de meest voorkomende meldingen bij gedeelde Excel-, Word- of PDF-bestanden is *"Bestand is vergrendeld voor bewerken door [gebruiker]"* of *"De bewerking kan niet worden voltooid omdat het bestand in een ander programma is geopend"*. Soms heeft een collega het bestand echt nog openstaan, maar vaak blijft een vergrendeling (*file lock*) hangen na een verbroken VPN-verbinding, slaapstand of vastgelopen Office-proces. Met dit stappenplan los je de blokkade veilig op zonder gegevensverlies.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding noemt de naam van een collega die het bestand al heeft gesloten | Verbroken SMB-sessie (bijv. na VPN-uitval of laptop dichtklappen) op de fileserver | Controleer open bestanden op de fileserver en sluit de hangende sessie in overleg |
| Melding zegt *"vergrendeld door uzelf"* of *"een andere gebruiker"* zonder naam | Verborgen Office-proces op de eigen werkplek of voorbeeldvenster in Windows Verkenner houdt het bestand vast | Sluit voorbeeldvenster in Verkenner en controleer actieve processen in Taakbeheer |
| Bestand op SharePoint is vergrendeld door één gebruiker | Bestand is handmatig **Uitgecheckt** (*Checked out*) of geopend in een oudere Office-versie zonder co-authoring | Controleer de uitcheckstatus in SharePoint Web en laat inchecken (of negeer uitchecken via eigenaar) |
| Bestand op netwerkschijf toont een verborgen `~$bestandsnaam.xlsx` bestand | Restant van een gecrasht Office-proces | Verifieer eerst op de fileserver dat er geen actieve schrijfsessie meer is |

## Stappenplan

1. Bepaal eerst waar het bestand staat: op een **netwerkschijf (fileserver / SMB)** of in **SharePoint / OneDrive**.
2. **Op de eigen werkplek (snelste controle):**
   - Schakel in Windows Verkenner het **Voorbeeldvenster** (*Preview pane*) uit — dit vergrendelt regelmatig PDF- en Office-bestanden.
   - Controleer in Taakbeheer of er nog een verborgen `EXCEL.EXE`, `WINWORD.EXE` of `Acrobat.exe` op de achtergrond draait en sluit deze netjes af.
3. **Op een Windows-fileserver (met beheerrechten op de server):**
   - Open **Computerbeheer > Gedeelde mappen > Geopende bestanden** (`fsmgmt.msc`) of gebruik PowerShell op de fileserver om de exacte houder van de lock te zien.

```powershell safe
# Uitvoeren op de Windows-fileserver (alleen-lezen controle van open bestanden)
Get-SmbOpenFile | Where-Object { $_.Path -like "*Kwartaalcijfers*" } |
    Select-Object FileId, ClientUserName, ClientComputerName, Path
```

4. Neem **altijd eerst contact op** met de gebruiker die de vergrendeling vasthoudt voordat je een SMB-sessie verbreekt. Heeft de gebruiker het bestand al gesloten of is de laptop uit? Dan mag de 2e lijn of gemachtigde beheerder de open file-handle sluiten via `Close-SmbOpenFile -FileId <ID>` (of in `fsmgmt.msc`).
5. **In SharePoint Online:**
   - Open de bibliotheek in de browser en kijk of er een rood pijltje naast het bestand staat (**Uitgecheckt**).
   - Laat de betreffende gebruiker op de drie puntjes klikken en **Inchecken** kiezen. Is die persoon afwezig? Een site-eigenaar kan via **Meer > Uitchecken negeren** de vergrendeling opheffen (let op: niet-opgeslagen lokale wijzigingen van die gebruiker vervallen dan).
   - Gaat het om een tijdelijke co-authoring lock na een crash in Excel/Word? Die verloopt in SharePoint meestal automatisch na ongeveer 10 minuten.

## Voorbeeld

```text output
Ticketnummer : M2612-0461
Melder       : H. Vermeulen (Financien)
Symptoom     : Excel-bestand \\fs01\Financien\Begroting2026.xlsx is alleen-lezen; melding 'vergrendeld door m.kok'.

Diagnose:
- Collega m.kok bevestigde dat zij Excel een uur geleden had gesloten en haar laptop op slaapstand zette.
- Op fs01 toonde Get-SmbOpenFile nog een actieve handle (FileId 48291044) vanaf laptop LT-088.

Actie:
1. Met toestemming van m.kok de hangende file-handle op fs01 gesloten via fsmgmt.msc.
2. Melder heeft het Excel-bestand opnieuw geopend; bewerken en opslaan werkte direct.
```

## Veelvoorkomende fouten

- Een open SMB-bestand op de fileserver direct afsluiten zonder de vermelde gebruiker te vragen: als iemand nog aan het typen is, kunnen wijzigingen verloren gaan of het bestand beschadigd raken.
- Handmatig een `~$`-bestand verwijderen terwijl de sessie op de server nog actief is.
- Bij SharePoint-bestanden direct de OneDrive-client resetten terwijl het bestand simpelweg was **Uitgecheckt**.
- Vergeten dat het **Voorbeeldvenster** in Windows Verkenner een PDF of Word-document ook kan vergrendelen bij hernoemen of verplaatsen.

## Controle achteraf

- Laat de melder het bestand openen, een kleine wijziging opslaan en opnieuw sluiten om te bevestigen dat de vergrendeling echt weg is.
- Controleer bij herhaalde meldingen op dezelfde netwerkschijf of er een instabiele VPN-verbinding of oud `.xls`-formaat (zonder co-authoring) speelt.
- Documenteer in het ticket wie de lock vasthield, of toestemming is verkregen en hoe de blokkade is opgeheven.

---
id: sd-fileserver-vorige-versies-shadow-copy
title: Per ongeluk overschreven bestand op netwerkschijf terugzetten via Vorige versies
category: servicedesk
subcategory: Windows 11 en werkplek
description: Herstel per ongeluk overschreven of verwijderde bestanden op een Windows-netwerkschijf met behulp van Vorige versies (Volume Shadow Copy).
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows Verkenner, Volume Shadow Copy, Windows Fileserver]
tags: [Vorige versies, Shadow Copy, VSS, netwerkschijf, fileserver, bestand herstellen, overschreven, back-up, Verkenner, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-fileserver-bestand-in-gebruik-vergrendeld, sharepoint-versiegeschiedenis-bestand-terugzetten, servicedesk-sharepoint-prullenbak-tweede-fase-herstel, toegang-geweigerd-rechten-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker op een netwerkschijf (zoals de H:- of S:-schijf) per ongeluk een belangrijk bestand overschrijft, leeg opslaat of verwijdert, hoeft niet direct een uitgebreide serverback-up aangesproken te worden. Als op de Windows-fileserver **Volume Shadow Copy (VSS)** is geconfigureerd, kun je via het tabblad **Vorige versies** in Windows Verkenner binnen enkele minuten een eerdere versie veilig terugzetten.

## Diagnose en mogelijkheden

| Situatie | Kan via Vorige versies? | Aanpak |
| --- | --- | --- |
| Bestand is overschreven en bestaat nog op dezelfde plek | Ja (via eigenschappen van het bestand zelf) | Open **Eigenschappen > Vorige versies** van het bestand en kopieer eerst naar een veilige plek |
| Bestand of map is volledig verwijderd van de netwerkschijf | Ja (via eigenschappen van de **bovenliggende map**) | Open **Eigenschappen > Vorige versies** van de bovenliggende map, open de snapshot en kopieer het bestand terug |
| Tabblad **Vorige versies** is leeg | VSS staat uit op het volume, de laatste snapshot is te oud, of gebruiker kijkt op een lokale/OneDrive-map | Controleer of het een SharePoint/OneDrive-map is (gebruik dan Versiegeschiedenis/Prullenbak) of escaleer voor back-upherstel |
| Bestand is net vandaag aangemaakt en na 10 minuten verwijderd | Meestal niet (VSS maakt doorgaans op vaste tijdstippen snapshots, bijv. 07:00 en 12:00) | Controleer tijdelijke Office-herstelbestanden (`AutoHerstel`) op de werkplek |

## Stappenplan

1. Vraag de gebruiker naar het **exacte pad** van het bestand (bijv. `S:\Projecten\2026\Planning.xlsx`), het **tijdstip** waarop het bestand nog goed was en of andere collega's intussen ook wijzigingen hebben gemaakt.
2. Open Windows Verkenner en navigeer naar het bestand (bij overschrijven) of naar de **bovenliggende map** (bij verwijderen).
3. Klik met de rechtermuisknop op het bestand of de map, kies **Eigenschappen** (in Windows 11 eerst **Meer opties weergeven**) en open het tabblad **Vorige versies**.
4. Wacht enkele seconden tot de lijst met beschikbare tijdstippen geladen is.
5. Kies bij voorkeur **Openen** of **Kopiëren** (in plaats van direct **Terugzetten**) zodat je de herstelde versie eerst onder een aparte naam (bijvoorbeeld `Planning_herstel_0700.xlsx`) kunt controleren zonder recent werk van collega's te overschrijven.
6. Wil je als beheerder op de fileserver controleren of VSS-snapshots op het betreffende volume actief zijn en welke tijdstippen bestaan? Gebruik dan onderstaand alleen-lezen commando op de fileserver.

```cmd safe
vssadmin list shadows
```

7. Staan er geen geschikte snapshots in **Vorige versies**? Registreer het exacte UNC-pad, de bestandsnaam en de gewenste hersteldatum/tijd en escaleer naar Infrastructuur / 2e lijn voor herstel vanuit het centrale back-upsysteem.

## Voorbeeld

```text output
Ticketnummer : M2612-0468
Melder       : T. van Leeuwen (Logistiek)
Symptoom     : Excel-bestand 'Rooster_December.xlsx' op S:\Planning per ongeluk leeggemaakt en opgeslagen om 14:15.

Diagnose:
- Bestand staat op netwerkschijf \\fs01\Afdelingen\Planning (VSS actief op 07:00 en 12:00).
- Vorige versie van vandaag 12:00 was beschikbaar.

Actie:
1. Via Eigenschappen > Vorige versies de versie van 12:00 geopend en gekopieerd als 'Rooster_December_1200.xlsx'.
2. Gebruiker controleerde de inhoud en bevestigde dat alle gegevens van vanochtend aanwezig waren.
3. Lege bestand hernoemd en herstelde versie op de oorspronkelijke naam gezet.
```

## Veelvoorkomende fouten

- Direct op **Terugzetten** klikken op een hele afdelingsmap, waardoor álle andere bestanden in die map ook worden teruggezet naar een eerder tijdstip en werk van collega's verloren gaat.
- **Vorige versies** proberen te gebruiken op een OneDrive- of SharePoint-map: daarvoor gebruik je de **Versiegeschiedenis** en **Prullenbak** in de browser.
- Niet controleren of het tabblad **Eigenschappen** van het bestand zelf is geopend terwijl het bestand al verwijderd was (je moet dan op de bovenliggende map klikken).
- Vergeten om bij een herstelverzoek naar de 2e lijn het volledige UNC-pad (`\\server\share\pad`) mee te geven in plaats van alleen een lokale schijfletter (`S:\`).

## Controle achteraf

- Laat de gebruiker het teruggezette bestand openen en verifiëren of de inhoud en opmaak kloppen.
- Verwijder eventuele tijdelijke kopieën pas nadat de gebruiker akkoord heeft gegeven.
- Leg in het ticket het UNC-pad, het gekozen hersteltijdstip en de gebruikte methode (VSS of escalatie naar back-up) vast.

---
id: sd-zip-bestand-uitpakken-pad-te-lang
title: ZIP-archief kan niet uitgepakt worden door te lang pad of beveiligingsblokkade
category: servicedesk
subcategory: Windows 11 en werkplek
description: Los foutmeldingen bij het uitpakken van ZIP-bestanden op die ontstaan door de Windows-padlengtelimiet (260 tekens), Mark of the Web-blokkade of corrupte downloads.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows Verkenner, PowerShell, NTFS]
tags: [ZIP, uitpakken, pad te lang, 260 tekens, Mark of the Web, blokkering opheffen, Unblock-File, Expand-Archive, bestandsbeheer, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-onedrive-known-folder-move-bureaublad, sd-fileserver-bestand-in-gebruik-vergrendeld, sd-usb-encryptie-bitlocker-to-go-wachtwoord, servicedesk-sharepoint-verkenner-sync-vastgelopen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers krijgen bij het uitpakken van gedownloade of per e-mail ontvangen ZIP-bestanden regelmatig meldingen zoals *"Het pad is te lang"*, *"De gecomprimeerde map is ongeldig"* of blokkades bij het openen van de uitgepakte bestanden. Dit gebeurt vooral wanneer het ZIP-bestand diep in een OneDrive- of SharePoint-mapstructuur staat (waar het basispad al lang is) of wanneer Windows het bestand als extern gedownload markeert (*Mark of the Web*). Met dit stappenplan los je het probleem snel en veilig op.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding *"Bestandsnaam of -extensie is te lang"* of *"Pad is te lang"* | De totale padlengte (map + bestandsnaam) overschrijdt de klassieke Windows Verkenner-limiet van 260 tekens | Verplaats het ZIP-bestand tijdelijk naar een kort pad (bijv. `C:\Temp\`) en pak het daar uit |
| Uitgepakte bestanden openen met waarschuwing of macro's/scripts zijn geblokkeerd | Het ZIP-bestand heeft het beveiligingskenmerk *Mark of the Web* (`Zone.Identifier`) | Hef de blokkering op het ZIP-bestand op vóór het uitpakken (alleen bij vertrouwde bron!) |
| Melding *"De gecomprimeerde map is ongeldig"* of archief is 0 KB | Onvolledige download, geblokkeerde e-mailbijlage of niet-standaard compressiemethode (bijv. `.7z` of AES-versleuteld ZIP) | Controleer bestandsgrootte, download opnieuw of gebruik een goedgekeurde tool zoals 7-Zip |
| Melding *"Toegang geweigerd"* bij uitpakken | Doelmap is alleen-lezen of gebruiker heeft geen schrijfrechten | Kies een map met schrijfrechten, zoals `Downloads` of `Documenten` |

## Stappenplan

1. Controleer eerst bij de gebruiker of het ZIP-bestand afkomstig is van een **vertrouwde afzender of website**. Behandel onverwachte ZIP-bijlagen met uitvoerbare bestanden (`.exe`, `.js`, `.vbs`, `.iso`) altijd als verdacht en pak deze **niet** uit.
2. Controleer de bestandsgrootte van het ZIP-bestand: is het 0 KB of veel kleiner dan verwacht, laat het bestand dan opnieuw downloaden.
3. **Bij een te lang pad:**
   - Kopieer het ZIP-bestand naar een kort lokaal pad, bijvoorbeeld `C:\Temp\in.zip` (of `C:\Users\<gebruiker>\a.zip` als `C:\Temp` niet schrijfbaar is).
   - Pak het bestand daar uit met een korte doelmapnaam en verkort zo nodig te diepe submapnamen voordat je de bestanden terugzet naar SharePoint/OneDrive.
4. **Bij beveiligingsblokkade (*Mark of the Web*) op een vertrouwd ZIP-bestand:**
   - Klik met de rechtermuisknop op het ZIP-bestand > **Eigenschappen** > vink onderaan **Blokkering opheffen** aan > **Toepassen**. Doe dit *vóór* het uitpakken, zodat alle bestanden in het archief direct vrijgegeven zijn.
5. Je kunt een vertrouwd ZIP-bestand ook overzichtelijk via PowerShell deblokkeren en naar een kort pad uitpakken:

```powershell safe
# Controleer of het ZIP-bestand bestaat en bekijk de grootte
Get-Item "C:\Temp\export.zip" | Select-Object Name, Length, LastWriteTime

# Alleen bij een geverifieerd vertrouwd bestand: hef Mark of the Web op en pak uit
Unblock-File -Path "C:\Temp\export.zip"
Expand-Archive -Path "C:\Temp\export.zip" -DestinationPath "C:\Temp\out" -Force
```

6. Ondersteunt Windows Verkenner de compressie of wachtwoordbeveiliging (AES-256) niet? Controleer of een door de organisatie goedgekeurde archiveringstool (zoals 7-Zip via het Bedrijfsportaal/Software Center) beschikbaar is.

## Voorbeeld

```text output
Ticketnummer : M2612-0474
Melder       : E. de Groot (Bouwprojecten)
Symptoom     : Kan tekeningenpakket.zip niet uitpakken in gesynchroniseerde SharePoint-map; foutmelding 'Pad is te lang'.

Diagnose:
- Basispad in OneDrive was al 148 tekens lang (C:\Users\edegroot\OneDrive - Bedrijf\Projecten\...).
- In het ZIP-bestand zaten 4 geneste submappen waardoor de totale lengte op 278 tekens uitkwam.

Actie:
1. ZIP-bestand gekopieerd naar C:\Temp\pakket.zip en uitgepakt naar C:\Temp\uit.
2. Overbodige tussenliggende mapnamen ingekort met akkoord van gebruiker.
3. Uitgepakte bestanden daarna zonder fouten geüpload naar de SharePoint-projectmap.
```

## Veelvoorkomende fouten

- **Blokkering opheffen** toepassen op een ZIP-bestand uit een onbekende of verdachte e-mail zonder de herkomst te verifiëren.
- Het ZIP-bestand eerst uitpakken en daarna proberen 200 losse bestanden één voor één te deblokkeren, in plaats van het ZIP-bestand zelf vóór het uitpakken te deblokkeren.
- Uitgepakte bestanden met een te lang pad toch terugslepen naar een diepe OneDrive-map, waardoor OneDrive daarna synchronisatiefouten geeft (SharePoint/OneDrive kent een eigen maximale URL-lengte van 400 tekens).
- Niet controleren of een gedownload ZIP-bestand in werkelijkheid een foutpagina (HTML) van een webportaal is die als `.zip` is opgeslagen.

## Controle achteraf

- Controleer samen met de gebruiker of alle verwachte bestanden zijn uitgepakt en geopend kunnen worden.
- Ruim tijdelijke bestanden in `C:\Temp` op nadat de gebruiker de bestanden op de definitieve locatie heeft opgeslagen.
- Leg in het ticket vast wat de oorzaak was (padlengte, Mark of the Web of compressieformaat) en adviseer bij herhaalde padproblemen om de mappenstructuur korter te houden.

---
id: sd-usb-encryptie-bitlocker-to-go-wachtwoord
title: Beveiligde USB-stick (BitLocker To Go) openen en wachtwoord wijzigen of herstellen
category: servicedesk
subcategory: Hardware en randapparatuur
description: Help gebruikers een met BitLocker To Go versleutelde USB-stick te ontgrendelen, het wachtwoord te wijzigen of een vergeten wachtwoord via de herstelsleutel op te lossen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [BitLocker To Go, Windows 11, USB-opslag]
tags: [BitLocker To Go, USB-stick, encryptie, versleuteling, wachtwoord vergeten, herstelsleutel, 48 cijfers, ontgrendelen, databeveiliging, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-usb-stick-geblokkeerd-beleid-uitleggen, sd-zip-bestand-uitpakken-pad-te-lang, toegang-geweigerd-rechten-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel organisaties is opslag op verwisselbare media alleen toegestaan wanneer de USB-stick versleuteld is met **BitLocker To Go**. Gebruikers bellen de servicedesk wanneer zij een versleutelde stick met een hangsloticoon niet kunnen openen, hun wachtwoord zijn vergeten of het wachtwoord willen wijzigen. Met deze procedure controleer je de status van de USB-stick, help je bij ontgrendelen of wachtwoordbeheer en handel je vergeten wachtwoorden veilig af.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| USB-station toont een geel/grijs hangslot in Verkenner en opent niet | Station is vergrendeld door BitLocker To Go | Dubbelklik op het station en voer het ingestelde BitLocker-wachtwoord in |
| Gebruiker is het BitLocker To Go-wachtwoord vergeten | Alleen te ontgrendelen met de 48-cijferige BitLocker-herstelsleutel | Zoek de herstelsleutel op (afgedrukt, in Microsoft-account/Entra ID of in AD/Intune via 2e lijn) |
| Melding *"Schijf is tegen schrijven beveiligd"* bij kopiëren naar onversleutelde USB | Bedrijfsbeleid dwingt BitLocker-versleuteling af voordat schrijven naar USB is toegestaan | Leg het beleid uit en versleutel de USB-stick eerst met BitLocker To Go (indien toegestaan) |
| USB-stick met BitLocker To Go werkt niet op een Mac of oudere tv/printer | BitLocker To Go is een Windows-functie en wordt standaard niet gelezen door macOS of randapparatuur | Gebruik voor uitwisseling met externen/macOS een goedgekeurde methode zoals SharePoint of beveiligde bestandsoverdracht |

## Stappenplan

1. Plaats de USB-stick in de Windows-werkplek en noteer de toegewezen schijfletter (bijvoorbeeld `E:`) in Windows Verkenner.
2. Controleer via een verhoogde opdrachtprompt of PowerShell (of door te dubbelklikken in Verkenner) de BitLocker-status en de bijbehorende **Herstelsleutel-ID** (*Key Protector ID*).

```powershell safe
# Controleer BitLocker-status van verwisselbare stations (uitvoeren als administrator)
manage-bde -status E:
```

3. **Normaal ontgrendelen:** dubbelklik in Verkenner op de USB-stick en laat de gebruiker het BitLocker-wachtwoord invoeren. Let op Caps Lock en toetsenbordindeling (`VS-Internationaal` versus `Nederlands`).
4. **Wachtwoord wijzigen (wanneer het huidige wachtwoord bekend is):**
   - Ontgrendel de USB-stick eerst.
   - Klik met de rechtermuisknop op het USB-station in Verkenner > **BitLocker beheren** (of ga naar **Configuratiescherm > BitLocker-stationsversleuteling**).
   - Kies onder het verwisselbare station voor **Wachtwoord wijzigen** en kies een sterk nieuw wachtwoord.
5. **Wachtwoord vergeten (herstelsleutel nodig):**
   - Klik in het ontgrendelscherm op **Meer opties > Herstelsleutel invoeren**.
   - Noteer de eerste 8 tekens van de getoonde **Herstelsleutel-ID**.
   - Controleer of de gebruiker de 48-cijferige herstelsleutel destijds heeft opgeslagen of afgedrukt, of laat de 2e lijn (na identiteitscontrole!) controleren of de sleutel is opgeslagen in **Active Directory** of **Microsoft Entra ID / Intune**.
6. Is er nergens een herstelsleutel bekend? Leg dan eerlijk uit dat BitLocker-versleuteling niet te omzeilen is: zonder wachtwoord of herstelsleutel zijn de gegevens op de stick niet terug te halen. De stick kan dan alleen opnieuw worden geformatteerd (waarbij alle data wordt gewist).

## Voorbeeld

```text output
Ticketnummer : M2612-0481
Melder       : D. Brouwer (Buitendienst)
Symptoom     : Kan zakelijke USB-stick (station E:) niet openen; BitLocker To Go-wachtwoord vergeten na vakantie.

Diagnose:
- manage-bde -status E: toonde status 'Locked' met sleutelbeveiligers Password en Numerical Password.
- Herstelsleutel-ID begon met 4A9F2C10.
- Gebruiker had de afgedrukte herstelsleutel niet meer.

Actie:
1. Identiteit van melder geverifieerd volgens servicedeskprocedure.
2. Ticket doorgezet naar 2e lijn (Werkplekbeheer) met Herstelsleutel-ID 4A9F2C10 en laptopnaam waarop de stick was versleuteld.
3. 2e lijn vond de 48-cijferige sleutel in AD/Entra; gebruiker ontgrendelde de stick en stelde direct een nieuw wachtwoord in via 'BitLocker beheren'.
```

## Veelvoorkomende fouten

- Een 48-cijferige BitLocker-herstelsleutel verstrekken zonder de identiteit van de aanvrager te verifiëren of te controleren of de gebruiker eigenaar van de data is.
- De USB-stick zomaar formatteren voordat gecontroleerd is of de herstelsleutel in Active Directory, Microsoft Entra ID of de persoonlijke documentatie van de gebruiker staat.
- De herstelsleutel als platte tekst in een e-mail of open ticketveld laten staan na het oplossen van het incident.
- Gebruikers adviseren vertrouwelijke data op een onversleutelde USB-stick te zetten als workaround, in strijd met het informatiebeveiligingsbeleid.

## Controle achteraf

- Controleer samen met de gebruiker dat de USB-stick na het instellen van het nieuwe wachtwoord veilig wordt uitgeworpen, opnieuw aangesloten en met het nieuwe wachtwoord opent.
- Adviseer de gebruiker om de herstelsleutel veilig te bewaren (niet op de USB-stick zelf!) of bij voorkeur direct via OneDrive/SharePoint te werken als een USB-stick niet strikt noodzakelijk is.
- Leg in het ticket vast dat de identiteit is geverifieerd en noteer **nooit** het wachtwoord of de volledige 48-cijferige herstelsleutel in het ticket.
