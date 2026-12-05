---
id: servicedesk-outlook-verzendlimiet-grote-bijlagen-alternatief
title: Outlook verzendlimiet voor grote bijlagen oplossen en alternatief bieden
category: servicedesk
subcategory: Microsoft 365 en E-mail
description: Diagnoseert foutmeldingen bij te grote e-mailbijlagen in Outlook en biedt een veilig deelalternatief via OneDrive of SharePoint.
kind: procedure
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft Outlook, Exchange Online, OneDrive, SharePoint, PowerShell]
tags: [outlook, bijlage, verzendlimiet, attachment limit, maxsendsize, onedrive link, exchange online, grote bestanden, email fout, servicedesk, microsoft 365, base64]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [email-outlook-problemen-diagnosepad, servicedesk-onedrive-dubbele-bestanden-conflict-oplossen, servicedesk-sharepoint-machtigingen-overerving-verbroken, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Exchange Online Limits | https://learn.microsoft.com/en-us/office365/servicedesks/exchange-online-limits | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Gebruik deze procedure wanneer een gebruiker in Outlook de melding krijgt dat een bijlage de maximale grootte overschrijdt of wanneer een e-mail met grote bestanden terugkomt met een non-delivery report (NDR). Je controleert de oorzaak en begeleidt de gebruiker naar een veilig deelalternatief.

## Limieten en oorzaken
E-mail is niet ontworpen voor grote bestanden. Door MIME- en Base64-codering groeit een bijlage tijdens verzending met ongeveer 33 procent. Een PDF van 20 MB wordt daardoor circa 27 MB op de mailserver.

| Laag | Typische limiet | Gevolg bij overschrijding | Aanbevolen actie |
| :--- | :--- | :--- | :--- |
| Outlook desktopclient | 20 MB (registerstandaard POP/IMAP) of serverlimiet | Melding direct bij toevoegen van bijlage | Controleer beleid of gebruik cloudlink |
| Exchange Online postvak | 25 MB tot 35 MB (instelbaar tot 150 MB) | Fout bij verzenden of NDR `552 5.3.4` | Controleer `MaxSendSize` en `MaxReceiveSize` |
| Externe mailserver ontvanger | Vaak 10 MB tot 25 MB | E-mail stuitert terug vanaf extern domein | Deel via OneDrive of SharePoint in plaats van limiet te verhogen |
| Transportregel of DLP-beleid | Organisatiespecifiek | Bericht wordt geblokkeerd door compliance | Stem af met tweedelijn of securitybeheer |

> [!VERIFIEER] De exacte standaardlimiet (`MaxSendSize`) verschilt per Exchange Online-tenant en mailbeleid. Verhoog serverlimieten nooit zonder wijzigingsverzoek, omdat externe ontvangers vaak alsnog bij 25 MB blokkeren.

## Diagnose en veilig alternatief
Controleer eerst voor tweedelijns diagnose de ingestelde postvaklimiet in Exchange Online PowerShell en eventuele lokale registerwaarden op de werkplek.

```powershell safe
# Controleer verzend- en ontvangstlimiet van een postvak in Exchange Online
Get-Mailbox -Identity "j.devries@contoso.local" |
    Select-Object DisplayName, MaxSendSize, MaxReceiveSize

# Controleer of er een lokale Outlook-bijlagelimiet in het Windows-register staat
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Office\16.0\Outlook\Preferences" `
    -Name "MaximumAttachmentSize" -ErrorAction SilentlyContinue
```

Bied de gebruiker daarna direct het veilige alternatief aan via OneDrive voor Bedrijven of SharePoint:

```text safe
1. Upload het bestand naar OneDrive of de relevante SharePoint-bibliotheek.
2. Klik op Delen en kies "Specifieke personen" (niet "Iedereen met de koppeling").
3. Stel de machtiging in op "Kan weergeven" tenzij bewerken nodig is.
4. Stel bij externe ontvangers een vervaldatum in (bijvoorbeeld 14 dagen).
5. Kopieer de koppeling en plak deze in de Outlook-mail zonder fysieke bijlage.
```

## Voorbeeld
Een medewerker op werkplek `WS-MKT-08` binnen `contoso.local` wil een presentatie van 28 MB versturen naar een externe leverancier en krijgt direct een weigering van Exchange.

```text output
PS C:\> Get-Mailbox -Identity "j.devries@contoso.local" | Select-Object DisplayName, MaxSendSize, MaxReceiveSize

DisplayName  MaxSendSize               MaxReceiveSize
-----------  -----------               --------------
Jan de Vries 35 MB (36,700,160 bytes)  36 MB (37,748,736 bytes)

# Analyse: 28 MB bestand + 33% Base64-overhead = ~37,2 MB (> 35 MB MaxSendSize).
# Oplossing: Bestand geupload naar OneDrive en gedeeld met vervaldatum (14 dagen).
```

## Veelvoorkomende fouten
- Vergeten om Base64-overhead mee te rekenen, waardoor een bijlage van 20 MB op een 25 MB-limiet toch geweigerd wordt.
- De interne Exchange-limiet verhogen naar 100 MB, waarna de e-mail alsnog geweigerd wordt door de mailserver van de externe ontvanger.
- Een OneDrive-deellink aanmaken met de optie `Iedereen met de koppeling`, wat een onnodig datalekrisico veroorzaakt.
- Gebruikers adviseren om onbeveiligde publieke bestandsdiensten (zoals gratis WeTransfer-accounts) te gebruiken buiten het organisatiebeleid om.

## Controle achteraf
Laat de gebruiker de e-mail met de OneDrive- of SharePoint-koppeling verzenden en controleer of de ontvanger na aanmelding of verificatiecode het bestand kan openen. Leg de gekozen werkwijze kort vast in het ticket.
---
id: servicedesk-teams-scherm-delen-zwart-of-geblokkeerd
title: Zwart of geblokkeerd scherm bij scherm delen in Microsoft Teams oplossen
category: servicedesk
subcategory: Microsoft Teams
description: Verhelpt problemen waarbij scherm delen in Microsoft Teams een zwart beeld toont of wordt geblokkeerd door beleid of systeemrechten.
kind: troubleshooting
platform: Windows 11 / macOS
difficulty: gemiddeld
tech: [Microsoft Teams, Windows 11, macOS, Microsoft Intune, GPU-drivers]
tags: [teams, scherm delen, screen sharing, zwart scherm, black screen, geblokkeerd, teams cache, macos schermopname, teams policy, gpu driver, servicedesk, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [servicedesk-teams-vergaderruimte-beamer-geluid-diagnose, geen-internet-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Teams Screen Sharing Troubleshooting | https://learn.microsoft.com/en-us/microsoftteams/troubleshoot/meetings/screen-sharing-issues | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Gebruik deze handleiding wanneer deelnemers in een Microsoft Teams-vergadering een zwart vlak zien tijdens het delen van een scherm, of wanneer de deelknop grijs blijft of een machtigingsmelding geeft.

## Diagnosematrix
Stel eerst vast of het probleem optreedt bij het volledige bureaublad, een specifiek venster of ook in de Teams-webapp (`teams.microsoft.com`).

| Symptoom | Waarschijnlijke oorzaak | Eerste controle |
| :--- | :--- | :--- |
| Ontvangers zien zwart scherm bij delen | Verouderde GPU-driver, corrupte Teams-cache of DRM-beveiligd venster | Test scherm delen in Edge/Chrome webclient |
| Deelknop is grijs of uitgeschakeld | Deelnemersrol is `Genodigde` in plaats van `Presentator`, of Teams-beleid blokkeert delen | Controleer vergaderopties en `ScreenSharingMode` |
| Alleen een specifiek venster wordt zwart | Beveiligingssoftware, schermbeveiligingsbeleid of verouderde vensterrendering | Deel het volledige scherm in plaats van los venster |
| macOS weigert scherm delen direct | Systeemmachtiging `Scherm- en systeemaudio-opname` ontbreekt voor Teams | Controleer Systeeminstellingen onder Privacy en beveiliging |

> [!VERIFIEER] In de nieuwe Microsoft Teams-client op Windows 11 is de handmatige optie voor GPU-hardwareversnelling niet meer zichtbaar in de gebruikersinstellingen. De cachelocatie en macOS-privacynamen kunnen per OS-versie licht afwijken.

## Stappenplan voor controle en herstel
Controleer op Windows eerst de grafische driver en het Teams-vergaderbeleid van de gebruiker (voor beheerders met de MicrosoftTeams-module).

```powershell safe
# Controleer versie en status van de grafische adapter op de werkplek
Get-CimInstance Win32_VideoController |
    Select-Object Name, DriverVersion, DriverDate, Status

# Controleer Teams-vergaderbeleid voor scherm delen (via Teams PowerShell)
Get-CsTeamsMeetingPolicy -Identity Global |
    Select-Object Identity, ScreenSharingMode, AllowIPVideo
```

Blijft alleen de desktopclient zwart beeld tonen terwijl de webclient wel werkt, leeg dan de cache van de nieuwe Microsoft Teams-client op Windows 11:

```powershell change
# Sluit Microsoft Teams volledig af voordat de cache wordt geleegd
Get-Process -Name "ms-teams" -ErrorAction SilentlyContinue | Stop-Process -Force

# Verwijder lokale Teams-cache (nieuwe Teams-client)
$cachePad = Join-Path $env:LOCALAPPDATA "Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams"
if (Test-Path $cachePad) {
    Remove-Item -Path "$cachePad\*" -Recurse -Force -ErrorAction SilentlyContinue
}
```

## Voorbeeld
Een medewerker op `WS-DEV-12` (`10.20.10.44`) kan geen vensters delen in de Teams-desktopapp; collega's zien een zwart kader. Na controle blijkt de webclient wel te werken en wijst de GPU-driver op een verouderde versie.

```text output
PS C:\> Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion, Status

Name                   DriverVersion  Status
----                   -------------  ------
Intel(R) Iris(R) Xe    30.0.101.1660  OK

PS C:\> Get-CsTeamsMeetingPolicy -Identity Global | Select-Object Identity, ScreenSharingMode

Identity ScreenSharingMode
-------- -----------------
Global   EntireScreen

# Actie: Teams-cache geleegd en Intel grafische driver bijgewerkt via Windows Update.
# Resultaat: Scherm delen werkt direct zonder zwart beeld.
```

## Veelvoorkomende fouten
- Teams afsluiten met het kruisje rechtsboven waardoor het proces op de achtergrond actief blijft en de cache niet kan worden verwijderd.
- Vergeten te testen in de browser (`teams.microsoft.com`), waardoor onduidelijk blijft of de oorzaak in de client of in het Teams-beleid zit.
- Op macOS wel het vinkje bij `Schermopname` aanzetten maar Microsoft Teams daarna niet opnieuw opstarten.
- Over het hoofd zien dat een gebruiker in een externe vergadering als `Genodigde` is binnengekomen en door de organisator eerst tot `Presentator` moet worden gemaakt.

## Controle achteraf
Start een korte testvergadering met een collega of tweedelijns testaccount en deel zowel een enkel applicatievenster als het volledige scherm. Bevestig dat het beeld vloeiend meebeweegt zonder zwart vlak.
---
id: servicedesk-teams-vergaderruimte-beamer-geluid-diagnose
title: Beamer en geluid in een Microsoft Teams-vergaderruimte diagnosticeren
category: servicedesk
subcategory: Vergaderruimtes en AV
description: Structureert de eerstelijns en tweedelijns diagnose voor ontbrekend beeld op een beamer of geen audio in een Teams-vergaderruimte.
kind: troubleshooting
platform: Windows 11 / Microsoft Teams Rooms
difficulty: gemiddeld
tech: [Microsoft Teams Rooms, Windows 11, HDMI, USB-audio, PowerShell]
tags: [teams, vergaderruimte, beamer, projector, hdmi, geluid, audio, microfoon, speaker, teams rooms, mtr, av diagnose, servicedesk]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [servicedesk-teams-scherm-delen-zwart-of-geblokkeerd, geen-internet-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Microsoft Teams Rooms Troubleshooting | https://learn.microsoft.com/en-us/microsoftteams/rooms/rooms-troubleshooting | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Gebruik dit diagnosepad wanneer in een vergaderruimte de beamer of het grote scherm geen beeld geeft, de deelnemers in Teams de ruimte niet horen of er geen geluid uit de luidsprekers komt.

## Snelle AV-diagnosetabel
Werk altijd van fysieke aansluiting naar besturingssysteem naar Teams-instelling. Zo voorkom je dat je software opnieuw installeert terwijl alleen het verkeerde HDMI-kanaal geselecteerd is.

| Klacht | Eerste fysieke check | Controle in Windows en Teams |
| :--- | :--- | :--- |
| Geen beeld op beamer of display | Stroom, bronselectie (`HDMI 1`/`HDMI 2`), stevige USB-C/HDMI-kabel | Druk `Win + P` en kies `Dupliceren` of `Uitbreiden`; controleer resolutie `1920x1080` |
| Geen geluid in de ruimte | Staat de soundbar of versterker aan en niet op mute | Kies in Windows en Teams het AV-apparaat in plaats van laptopspeakers of HDMI-monitor |
| Verre deelnemers horen de ruimte niet | Controleer fysieke mute-led (rood) op tafelmicrofoon of videobar | Controleer in Teams Apparaatinstellingen of de ruimtemicrofoon als invoer is gekozen |
| Zware echo tijdens vergadering | Staat er een tweede laptop met microfoon en speaker open in dezelfde ruimte | Zet alle persoonlijke laptops in de ruimte op `Ruimteaudio niet gebruiken` |

> [!VERIFIEER] Bij een dedicated Microsoft Teams Rooms-systeem (MTR op Windows of Android) beheer je apparaten en herstarts via het Teams Admin Center of de MTR-beheerconsole in plaats van standaard Windows-gebruikersinstellingen.

## Technische controle op een Windows-vergaderpc of laptop
Controleer met PowerShell of Windows de gekoppelde USB-audioapparaten en beeldschermadapters correct herkent zonder foutstatus.

```powershell safe
# Controleer aangesloten audio- en camera-apparaten en hun status
Get-PnpDevice -Class AudioEndpoint, Camera, Media |
    Where-Object { $_.Present -eq $true } |
    Select-Object Class, Status, FriendlyName |
    Sort-Object Class, FriendlyName

# Controleer actieve monitoren en videokaarten
Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorBasicDisplayParams |
    Select-Object InstanceName, Active
```

Als een HDMI- of USB-dock na slaapstand vastloopt, helpt een korte herstart van de Windows Audio-service vaak direct zonder de hele pc te herstarten:

```powershell change admin
# Herstart de Windows Audio-service om geblokkeerde audiostreams te herstellen
Restart-Service -Name "Audiosrv" -Force
Get-Service -Name "Audiosrv", "AudioEndpointBuilder" | Select-Object Name, Status
```

## Voorbeeld
In vergaderruimte `RM-02-Noord` (pc `MTR-RM02`, IP `10.20.10.52` binnen `contoso.local`) horen externe deelnemers niets en blijft de beamer blauw met `No Signal`.

```text output
PS C:\> Get-PnpDevice -Class AudioEndpoint, Camera | Where-Object { $_.Present -eq $true } | Select-Object Class, Status, FriendlyName

Class         Status FriendlyName
-----         ------ ------------
AudioEndpoint OK     Echo Cancelling Speakerphone (Poly Studio)
AudioEndpoint OK     HDMI Audio (Epson Beamer)
Camera        OK     Poly Studio USB Video

# Bevinding 1: Beamer stond op bron HDMI 2 terwijl tafelkabel op HDMI 1 zat.
# Bevinding 2: Teams gebruikte "HDMI Audio (Epson Beamer)" in plaats van "Poly Studio".
# Actie: Bron op HDMI 1 gezet en Poly Studio als speaker + microfoon geselecteerd.
```

## Veelvoorkomende fouten
- Een goedkope of beschadigde USB-C-naar-HDMI-adapter over het hoofd zien die geen stabiel 1080p-signaal doorgeeft.
- Alleen het standaard geluidsapparaat in Windows wijzigen terwijl Microsoft Teams nog een ander apparaat in de eigen app-instellingen vasthoudt.
- Meerdere deelnemers in dezelfde vergaderruimte laten inbellen met ingeschakelde laptopmicrofoon, wat direct rondzingen en echo veroorzaakt.
- Vergeten om na een kabelwissel de Teams-testoproep uit te voeren voordat de vergadering begint.

## Controle achteraf
Start in Microsoft Teams onder Instellingen en Apparaten een korte `Testoproep` om microfoon, speaker en camera te controleren, en open een willekeurige presentatie op volledig scherm om te bevestigen dat de beamer scherp en zonder flikkering weergeeft.
---
id: servicedesk-onedrive-dubbele-bestanden-conflict-oplossen
title: Dubbele bestanden en synchronisatieconflicten in OneDrive oplossen
category: servicedesk
subcategory: OneDrive en Bestandsbeheer
description: Legt uit hoe je dubbele bestanden met computernaam achtervoegsels en synchronisatieconflicten in OneDrive veilig samenvoegt en voorkomt.
kind: procedure
platform: Windows 11 / Microsoft 365
difficulty: gemiddeld
tech: [Microsoft OneDrive, SharePoint, Windows 11, Microsoft 365 Apps, PowerShell]
tags: [onedrive, dubbele bestanden, synchronisatieconflict, sync conflict, computernaam, versiegeschiedenis, office cache, bestandsbeheer, sharepoint sync, servicedesk, microsoft 365]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [servicedesk-sharepoint-machtigingen-overerving-verbroken, servicedesk-outlook-verzendlimiet-grote-bijlagen-alternatief, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Support OneDrive Duplicate Files | https://support.microsoft.com/en-us/office/duplicate-files-in-onedrive-fd47ce5e-8dd0-465e-9e3a-461e1a3cf613 | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Gebruik deze procedure wanneer OneDrive extra kopieen van bestanden aanmaakt met de computernaam achter de bestandsnaam (bijvoorbeeld `Begrooting-WS-FIN-14.xlsx`) of synchronisatieconflicten meldt. Je voorkomt dataverlies en herstelt een schone synchronisatie.

## Oorzaken van dubbele bestanden
OneDrive maakt uit veiligheidsoverwegingen een duplicaat aan zodra twee verschillende versies van hetzelfde bestand niet automatisch kunnen worden samengevoegd.

| Oorzaak | Herkenning | Oplossingsrichting |
| :--- | :--- | :--- |
| Gelijktijdig offline bewerken | Bestandsnaam krijgt `-COMPUTERNM` achtervoegsel | Vergelijk inhoud, voeg wijzigingen samen en verwijder duplicaat |
| Verouderde Office-aanmeldtoken | Gele uitroeptekens of melding `Upload geblokkeerd` in Office | Meld Office en OneDrive opnieuw aan en leeg referenties |
| Oude bestandsindelingen (`.xls`, `.doc`) | Geen co-authoring mogelijk bij gelijktijdig openen | Converteer naar `.xlsx` of `.docx` voor gelijktijdig bewerken |
| Vastgelopen OneDrive-syncdatabase | Sync blijft hangen op `Wijzigingen verwerken` | Voer een veilige OneDrive-reset uit zonder bestanden te wissen |

> [!VERIFIEER] Het pad van `OneDrive.exe` kan op Windows 11 zowel onder `%LOCALAPPDATA%\Microsoft\OneDrive` als onder `C:\Program Files\Microsoft OneDrive` staan, afhankelijk van een gebruikers- of machine-installatie.

## Stappenplan voor inventarisatie en herstel
Verwijder nooit blind bestanden met een computernaam in de titel. Inventariseer ze eerst en vergelijk de wijzigingsdatum en inhoud met de versie in de OneDrive-webinterface.

```powershell safe
# Zoek mogelijke conflictbestanden met de eigen computernaam in de OneDrive-map
$oneDrivePad = $env:OneDriveCommercial
if (-not $oneDrivePad) { $oneDrivePad = $env:OneDrive }

Get-ChildItem -Path $oneDrivePad -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -like "*$($env:COMPUTERNAME)*" } |
    Select-Object FullName, Length, LastWriteTime
```

Voer na het samenvoegen van wijzigingen en het opruimen van bevestigde duplicaten een reset van de OneDrive-syncclient uit als conflicten blijven terugkeren:

```powershell change
# Zoek OneDrive.exe en voer een veilige sync-reset uit (wist geen gebruikersbestanden)
$exe = @(
    "$env:LOCALAPPDATA\Microsoft\OneDrive\OneDrive.exe",
    "C:\Program Files\Microsoft OneDrive\OneDrive.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if ($exe) {
    Start-Process -FilePath $exe -ArgumentList "/reset"
}
```

## Voorbeeld
Een medewerker op `WS-FIN-14` (`contoso.local`) bewerkte een Excel-overzicht in de trein zonder internet, terwijl een collega het bestand op kantoor aanpaste.

```text output
PS C:\> Get-ChildItem -Path $env:OneDriveCommercial -Recurse -File | Where-Object { $_.Name -like "*WS-FIN-14*" } | Select-Object Name, Length, LastWriteTime

Name                                  Length LastWriteTime
----                                  ------ -------------
Kwartaalcijfers-Q4-WS-FIN-14.xlsx     148290 2026-12-01 16:42:10

# Actie: Beide versies naast elkaar geopend via Excel; 4 nieuwe rijen overgenomen
# in Kwartaalcijfers-Q4.xlsx, daarna duplicaat verplaatst naar de prullenbak.
# OneDrive-status na reset: "Uw bestanden zijn gesynchroniseerd".
```

## Veelvoorkomende fouten
- Conflictbestanden direct permanent verwijderen zonder te controleren of de nieuwste wijzigingen juist in het bestand met de computernaam staan.
- De lokale OneDrive-map handmatig weggooien terwijl bestanden nog niet geupload zijn naar de cloud, wat direct tot dataverlies leidt.
- Gebruikers laten werken in oude `.xls`- of `.doc`-formaten in gedeelde SharePoint-mappen, waardoor bij gelijktijdig openen steeds nieuwe conflicten ontstaan.
- Vergeten om in OneDrive-instellingen te controleren of `Office-toepassingen gebruiken om geopende Office-bestanden te synchroniseren` aan staat.

## Controle achteraf
Controleer het OneDrive-wolkje in het systeemvak op een groen vinkje zonder waarschuwingen en verifieer in de webinterface van OneDrive of SharePoint onder `Versiegeschiedenis` dat het definitieve bestand recent is bijgewerkt.
---
id: servicedesk-sharepoint-machtigingen-overerving-verbroken
title: Verbroken machtigingsovererving in SharePoint analyseren en herstellen
category: servicedesk
subcategory: SharePoint en Machtigingen
description: Laat zien hoe je unieke machtigingen na verbroken overerving in SharePoint opspoort, veilig herstelt en toegangsproblemen oplost.
kind: procedure
platform: Microsoft 365 / SharePoint Online
difficulty: gevorderd
tech: [SharePoint Online, Microsoft 365, PnP PowerShell, Microsoft Entra ID]
tags: [sharepoint, machtigingen, overerving, inheritance, unieke machtigingen, broken inheritance, toegang geweigerd, access denied, bibliotheek, pnp powershell, servicedesk, beveiliging]
wp: [B1-K2-W2, B1-K3-W1, P2-K1-W2]
related: [servicedesk-onedrive-dubbele-bestanden-conflict-oplossen, servicedesk-outlook-verzendlimiet-grote-bijlagen-alternatief, itil-incident-probleem-wijziging, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Customize SharePoint Permissions | https://learn.microsoft.com/en-us/sharepoint/customize-sharepoint-site-permissions | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Gebruik deze procedure wanneer medewerkers in SharePoint Online onverwacht de melding `Toegang geweigerd` krijgen op een specifieke map of bibliotheek, of wanneer machtigingen onoverzichtelijk zijn geworden door verbroken overerving.

## Overerving versus unieke machtigingen
Standaard erven bibliotheken, mappen en bestanden alle rechten van de bovenliggende SharePoint-site. Zodra iemand op een map de overerving verbreekt (`Overerving van machtigingen stoppen`), worden wijzigingen op siteniveau niet meer automatisch doorgevoerd.

| Situatie | Gevolg voor beheer en gebruikers | Aanbevolen aanpak |
| :--- | :--- | :--- |
| Standaard overerving actief | Nieuwe leden van de sitegroep krijgen direct juiste rechten | Houd deze standaard zoveel mogelijk aan |
| Overerving verbroken op bibliotheek | Beheersbaar bij strikte scheiding (bijv. HR-documenten) | Gebruik duidelijke Entra ID-beveiligingsgroepen |
| Overerving verbroken op losse mappen/items | Onoverzichtelijk, risico op `Toegang geweigerd` en trage queries | Herstel overerving of verplaats gevoelige data naar eigen bibliotheek |
| Status `Beperkte toegang` (Limited Access) | Automatisch toegekend zodat gebruiker naar een diepere map kan navigeren | Niet handmatig verwijderen; verdwijnt na herstel van overerving |

> [!VERIFIEER] Voor verbinding met `PnP.PowerShell` vereist Microsoft tegenwoordig doorgaans een geregistreerde Entra ID-app (`-ClientId`). Microsoft adviseert bovendien ruim onder de grens van 50.000 unieke machtigingsscopes per bibliotheek te blijven (bij voorkeur maximaal 5.000).

## Analyseren en herstellen met PnP PowerShell
Inventariseer eerst welke bibliotheken of mappen unieke machtigingen hebben voordat je overerving herstelt. Overleg bij vertrouwelijke mappen altijd eerst met de site-eigenaar.

```powershell safe
# Verbind met de SharePoint-site (vul eigen tenant en geregistreerde ClientId in)
Connect-PnPOnline -Url "https://contoso.sharepoint.com/sites/Projecten" -Interactive -ClientId "00000000-0000-0000-0000-000000000000"

# Toon alle lijsten en bibliotheken met verbroken overerving
Get-PnPList -Includes HasUniqueRoleAssignments |
    Where-Object { $_.Hidden -eq $false -and $_.HasUniqueRoleAssignments -eq $true } |
    Select-Object Title, ItemCount, HasUniqueRoleAssignments

# Controleer specifieke mappen in de bibliotheek Documenten op unieke machtigingen
Get-PnPListItem -List "Documenten" -Fields "FileRef", "FSObjType" -PageSize 500 |
    Where-Object { $_["FSObjType"] -eq 1 } |
    ForEach-Object {
        $uniek = Get-PnPProperty -ClientObject $_ -Property HasUniqueRoleAssignments
        if ($uniek) {
            [PSCustomObject]@{ Map = $_["FileRef"]; UniekeMachtigingen = $uniek }
        }
    }
```

Wanneer na akkoord van de data-eigenaar een map weer de rechten van de bibliotheek moet overnemen, herstel je de overerving gericht op dat item:

```powershell change admin
# Herstel machtigingsovererving voor een goedgekeurde map (verwijdert unieke uitzonderingen)
$mapItem = Get-PnPListItem -List "Documenten" -Id 42
$mapItem.ResetRoleInheritance()
Invoke-PnPQuery
```

## Voorbeeld
Een nieuwe medewerker is lid van de groep `Projecten Leden` op `contoso.sharepoint.com/sites/Projecten`, maar krijgt `Toegang geweigerd` in de map `Offertes-2026`.

```text output
PS C:\> Get-PnPListItem -List "Documenten" -Id 42 | Select-Object Id, @{N="Map";E={$_["FileRef"]}}, HasUniqueRoleAssignments

Id Map                                           HasUniqueRoleAssignments
-- ---                                           ------------------------
42 /sites/Projecten/Shared Documents/Offertes-2026                   True

# Oorzaak: Een oud-medewerker had ooit "Delen met specifieke personen" gebruikt en overerving verbroken.
# Actie: Akkoord van site-eigenaar verkregen en ResetRoleInheritance() uitgevoerd op item 42.
```

## Veelvoorkomende fouten
- Overerving op een map direct herstellen zonder akkoord van de site-eigenaar, waardoor vertrouwelijke HR- of financiele stukken plots zichtbaar worden voor alle siteleden.
- Rechten rechtstreeks aan losse gebruikersaccounts toekennen in plaats van aan SharePoint- of Entra ID-groepen.
- De functie `Machtigingen controleren` in de SharePoint-site-instellingen overslaan, waardoor verborgen directe deellinks onopgemerkt blijven.
- Zonder wijzigingsregistratie grootschalige rechtenaanpassingen uitvoeren, waardoor bij een audit niet meer te herleiden is wie toegang heeft aangepast.

## Controle achteraf
Gebruik in de SharePoint-webinterface bij de map onder `Toegang beheren` en `Geavanceerd` de knop `Machtigingen controleren` voor de betrokken gebruiker en bevestig dat de groepsrechten weer via overerving worden doorgegeven.
