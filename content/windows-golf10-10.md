---
id: win-upd-windows-update-log-get-windowsupdatelog
title: Windows Update ETL-logs omzetten naar leesbare tekst met Get-WindowsUpdateLog
category: windows
subcategory: Diagnostiek en Herstel
description: Zet binaire Event Tracing for Windows (ETL)-logbestanden van Windows Update om naar een leesbaar tekstbestand met Get-WindowsUpdateLog en analyseer updatefouten.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows Update, PowerShell]
tags: [get-windowsupdatelog, windows update, etl, logbestanden, troubleshooting, foutcodes, powershell, diagnostiek]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-update-client-logboek-reset, win-upd-dism-restorehealth-lokale-wim-bron, windows-powershell-get-hotfix-updatehistorie-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sinds Windows 10 en Windows 11 schrijft de Windows Update-client geen direct leesbaar `C:\Windows\WindowsUpdate.log` meer weg. In plaats daarvan worden gebeurtenissen opgeslagen als binaire Event Tracing for Windows (`.etl`)-bestanden om schijfbelasting te beperken. Wanneer een cumulatieve update of feature-update faalt met een algemene foutmelding in Instellingen, heb je de exacte foutcodes en download-URL's nodig. Met de PowerShell-cmdlet `Get-WindowsUpdateLog` voeg je de `.etl`-bestanden samen en decodeer je ze naar een leesbaar `.log`-bestand.

## Belangrijkste onderdelen en parameters

De bronbestanden staan standaard in `C:\Windows\Logs\WindowsUpdate\`. `Get-WindowsUpdateLog` gebruikt Microsoft-symbolen (TMF-bestanden) om de binaire gebeurtenissen om te zetten in leesbare tekstregels.

| Parameter | Functie | Praktijkgebruik |
| --- | --- | --- |
| `-LogPath` | Bepaalt het doelpad van het gegenereerde tekstbestand | Schrijf naar `C:\Temp\WindowsUpdate.log` in plaats van het bureaublad |
| `-ETLPath` | Geeft een alternatieve map of specifiek `.etl`-bestand op | Handig bij offline analyse van gekopieerde logs van een andere pc |
| `-ProcessingType` | Kiest tussen `XML` of `CSV` voor gestructureerde verwerking | Gebruik standaardtekst voor snelle zoekopdrachten met `Select-String` |
| `-ForceFlush` | Forceert dat actieve logbuffers direct naar schijf worden geschreven | Gebruik direct nadat een updatefout is opgetreden |
| `-Confirm` / `-Verbose` | Toont voortgang tijdens het downloaden van symbolen en samenvoegen | Nuttig om te zien of de symboolserver bereikbaar is |

## Stappenplan en commando's

Open een verhoogde PowerShell-sessie (als administrator) en genereer het logbestand in een tijdelijke werkmap. Met `-ForceFlush` zorg je dat de meest recente foutregels niet meer in het geheugen blijven hangen.

```powershell change admin
# Werkmap aanmaken indien nodig en ETL-logs omzetten naar leesbare tekst
New-Item -Path "C:\Temp" -ItemType Directory -Force | Out-Null
Get-WindowsUpdateLog -LogPath "C:\Temp\WindowsUpdate.log" -ForceFlush
```

Zodra het bestand is aangemaakt, filter je gericht op foutmeldingen, hexadecimale foutcodes (`0x800...` of `0x8024...`) en de gebruikte updateserver (WSUS of Windows Update).

```powershell safe
# Zoek naar foutmeldingen en foutcodes in het gegenereerde logbestand
Select-String -Path "C:\Temp\WindowsUpdate.log" -Pattern "FAILED|0x8024|0x800f|0x8007" |
    Select-Object -Last 30
```

Wil je controleren met welke WSUS-server of updatebron de client communiceert, zoek dan naar `ServiceUrl` of `WUServer` in hetzelfde logbestand.

```powershell safe
# Controleer de gebruikte download- en service-URL's
Select-String -Path "C:\Temp\WindowsUpdate.log" -Pattern "ServiceUrl|DownloadFile" |
    Select-Object -Last 15
```

## Voorbeeld

Hieronder zie je een typische selectie uit `C:\Temp\WindowsUpdate.log` waarbij een client een update niet kan downloaden vanaf een interne WSUS-server en foutcode `0x8024402f` rapporteert.

```text output
2026/11/14 09:14:22.4182104 4120  6218  ProtocolTalker  PT: Synchronizing server updates
2026/11/14 09:14:22.4190012 4120  6218  ProtocolTalker  PT: ServiceUrl = https://wsus.bedrijf.intern:8531/ClientWebService/client.asmx
2026/11/14 09:14:43.8021190 4120  6218  WebServices     WS error: There was an error communicating with the endpoint.
2026/11/14 09:14:43.8024501 4120  6218  ProtocolTalker  *FAILED* [8024402F] Method failed [CAgentProtocolTalker::SyncUpdates]
2026/11/14 09:14:43.8100442 4120  6218  Agent           *FAILED* [8024402F] Exit code = 0x8024402F
```

De combinatie van `WebServices` en `0x8024402F` wijst direct op een netwerk-, proxy- of TLS-verbindingsprobleem met de WSUS-server in plaats van een corrupt Windows-image.

## Veelvoorkomende fouten

- **Veel `No Format Information found`-regels in het log**: de werkplek heeft geen internettoegang tot de Microsoft-symboolserver (`msdl.microsoft.com`). Kopieer in dat geval de `.etl`-bestanden uit `C:\Windows\Logs\WindowsUpdate\` naar een beheerwerkstation met internettoegang en draai daar `Get-WindowsUpdateLog -ETLPath`.
- **Geen administratorrechten gebruikt**: zonder verhoogde rechten kan `-ForceFlush` niet worden uitgevoerd en kunnen sommige ETL-bestanden niet worden gelezen.
- **Alleen op het woord `Error` zoeken**: het Windows Update-log bevat ook onschuldige meldingen met `Error = 0x00000000`. Filter daarom gericht op `*FAILED*` of specifieke `0x80`-foutcodes.
- **Vergeten naar de tijdstempels te kijken**: oude fouten van weken geleden blijven in de ETL-rotatie staan. Kijk altijd eerst naar de laatste regels met `Select-Object -Last`.

## Controle achteraf

Controleer of het gegenereerde tekstbestand daadwerkelijk gevuld is en actuele tijdstempels bevat van de laatste updatepoging.

```powershell safe
# Controleer bestandsgrootte en de laatste 10 regels van het logbestand
Get-Item -Path "C:\Temp\WindowsUpdate.log" | Select-Object Name, Length, LastWriteTime
Get-Content -Path "C:\Temp\WindowsUpdate.log" -Tail 10
```

---
id: win-upd-dism-restorehealth-lokale-wim-bron
title: DISM /RestoreHealth uitvoeren met lokale install.wim of install.esd bij fout 0x800f081f
category: windows
subcategory: Diagnostiek en Herstel
description: Los DISM-fout 0x800f081f op door de Windows Component Store (WinSxS) te herstellen met een lokale install.wim of install.esd vanaf een gekoppelde Windows-ISO.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, DISM, Windows Update]
tags: [dism, restorehealth, 0x800f081f, install.wim, install.esd, winsxs, sfc, herstel]
wp: [B1-K1-W3, P2-K1-W2]
related: [dism-image-capture-apply-basis, win-upd-in-place-repair-upgrade-iso, win-upd-windows-update-log-get-windowsupdatelog]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer systeembestanden in Windows 10 of Windows 11 beschadigd zijn, is `DISM /Online /Cleanup-Image /RestoreHealth` de standaardstap om de Component Store (`C:\Windows\WinSxS`) te repareren. Op zakelijke werkplekken met WSUS, strenge firewalls of zonder internettoegang mislukt dit commando vaak met foutcode `0x800f081f` (*The source files could not be found*). Door een lokale Windows-ISO te koppelen en expliciet naar de juiste editie-index in `install.wim` of `install.esd` te verwijzen, herstel je de Component Store betrouwbaar zonder afhankelijkheid van Windows Update.

## Belangrijkste onderdelen en parameters

Een Windows-ISO bevat meestal meerdere edities (zoals Home, Pro en Enterprise) binnen één WIM- of ESD-bestand. Je moet exact de index kiezen die overeenkomt met de geïnstalleerde Windows-editie en -versie.

| Parameter | Betekenis | Opmerking |
| --- | --- | --- |
| `/Get-WimInfo` | Toont alle edities en bijbehorende indexnummers in het image | Werkt voor zowel `install.wim` als `install.esd` |
| `/Online` | Richt DISM op het actief draaiende Windows-besturingssysteem | Vereist verhoogde administratorrechten |
| `/Cleanup-Image /RestoreHealth` | Scant en repareert corrupte pakketten in `WinSxS` | Leest gezonde bestanden uit de opgegeven bron |
| `/Source:WIM:<pad>:<index>` | Gebruikt een ongecomprimeerd `install.wim`-bestand als bron | Vervang `WIM:` door `ESD:` bij een `install.esd`-bestand |
| `/LimitAccess` | Voorkomt dat DISM contact zoekt met Windows Update | Essentieel in offline of WSUS-omgevingen |

## Stappenplan en commando's

Controleer eerst welke Windows-editie en -versie op de client draait, koppel de bijpassende ISO-afbeelding en vraag de beschikbare indexnummers op.

```powershell change admin
# Controleer de geïnstalleerde Windows-editie en versie
Get-ComputerInfo | Select-Object WindowsProductName, WindowsVersion, OsBuildNumber

# Koppel de Windows-ISO en bekijk de toegewezen stationsletter
$iso = Mount-DiskImage -ImagePath "C:\Temp\Win11_24H2_Dutch_x64.iso" -PassThru
$driveLetter = ($iso | Get-Volume).DriveLetter
Write-Output "ISO gekoppeld op schijf: ${driveLetter}:"
```

Vraag vervolgens met `dism.exe` de indexlijst op uit `sources\install.wim` (of `install.esd` als de ISO via de Media Creation Tool is gemaakt).

```cmd admin
dism /Get-WimInfo /WimFile:E:\sources\install.wim
```

Voer daarna de reparatie uit met het juiste indexnummer (bijvoorbeeld index `6` voor Windows 11 Pro) en sluit af met een controle via System File Checker (`sfc /scannow`).

```cmd admin
dism /Online /Cleanup-Image /RestoreHealth /Source:WIM:E:\sources\install.wim:6 /LimitAccess
sfc /scannow
```

Gebruik je een `install.esd`-bestand, pas de bronparameter dan aan naar `/Source:ESD:E:\sources\install.esd:6`.

## Voorbeeld

Hieronder zie je de uitvoer van het opvragen van de WIM-index en een geslaagde `/RestoreHealth`-herstelactie vanaf een gekoppelde ISO op schijf `E:`.

```text output
Index : 1
Name : Windows 11 Home
Description : Windows 11 Home
Size : 18,412,504,210 bytes

Index : 6
Name : Windows 11 Pro
Description : Windows 11 Pro
Size : 18,741,092,684 bytes

Deployment Image Servicing and Management tool
Image Version: 10.0.26100.2033

[==========================100.0%==========================] The restore operation completed successfully.
The operation completed successfully.
```

## Veelvoorkomende fouten

- **Verkeerde Windows-versie of taal in de ISO**: een ISO van Windows 11 23H2 gebruiken voor een 24H2-systeem (of Engels op een Nederlandse basisinstallatie) leidt opnieuw tot `0x800f081f`. De hoofdversie, architectuur en basistaal moeten overeenkomen.
- **`WIM:` gebruiken voor een `.esd`-bestand**: als de ISO een `install.esd` bevat maar je `/Source:WIM:` opgeeft, kan DISM de bron niet openen. Controleer vooraf met `dir E:\sources\install.*` welke extensie aanwezig is.
- **Verkeerde index opgegeven**: index 1 is vrijwel altijd Windows Home, niet Pro of Enterprise. Controleer de index altijd eerst met `/Get-WimInfo`.
- **ISO vergeten los te koppelen**: na afloop blijft de virtuele dvd-schijf gekoppeld totdat je `Dismount-DiskImage` uitvoert of herstart.

## Controle achteraf

Verifieer dat de Component Store nu als gezond wordt gerapporteerd en koppel het ISO-bestand netjes los.

```powershell change admin
# Controleer de status van de Component Store en ontkoppel de ISO
dism /Online /Cleanup-Image /CheckHealth
Dismount-DiskImage -ImagePath "C:\Temp\Win11_24H2_Dutch_x64.iso"
```

---
id: win-upd-cab-msu-handmatig-installeren
title: Losse Windows-updates (.msu en .cab) handmatig installeren en verwijderen met wusa en DISM
category: windows
subcategory: Windows 11 Beheer
description: Installeer, pak uit en verwijder zelfstandige Windows-updatepakketten in .msu- en .cab-formaat vanaf de opdrachtregel met wusa.exe en dism.exe.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows Update, DISM]
tags: [wusa, dism, msu, cab, handmatige update, kb, hotfix, windows update]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-update-hotfix-wusa, win-upd-microsoft-update-catalog-gebruiken, windows-powershell-get-hotfix-updatehistorie-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In beheeromgevingen zonder directe internettoegang, bij het testen van een out-of-band beveiligingspatch of wanneer Windows Update zelf vastloopt, moet je een losse update handmatig kunnen installeren of terugdraaien. Microsoft levert updates aan als `.msu` (Microsoft Update Standalone Package) of als `.cab` (Cabinet-pakket). Met `wusa.exe` en `dism.exe` voer je deze bewerkingen stil, reproduceerbaar en scriptbaar uit.

## Belangrijkste onderdelen en parameters

Het juiste gereedschap hangt af van de bestandsextensie en of je meer logging en controle over de Component Store nodig hebt.

| Bestandstype | Standaardtool | Belangrijke parameters | Gebruikssituatie |
| --- | --- | --- | --- |
| `.msu` | `wusa.exe` | `/quiet /norestart /log:<pad>` | Zelfstandige beveiligings- en cumulatieve updates installeren |
| `.msu` (verwijderen) | `wusa.exe` | `/uninstall /kb:<nummer> /quiet /norestart` | Specifieke geïnstalleerde KB-update terugdraaien |
| `.cab` | `dism.exe` | `/Online /Add-Package /PackagePath:<pad> /NoRestart` | Losse `.cab`-pakketten, taalpakketten of uitgepakte updates installeren |
| `.cab` (verwijderen) | `dism.exe` | `/Online /Remove-Package /PackageName:<naam>` | Pakket verwijderen wanneer `wusa /uninstall` niet ondersteund wordt |

## Stappenplan en commando's

Installeer een gedownload `.msu`-pakket stil zonder geforceerde herstart en schrijf een eigen eventlogbestand weg voor foutdiagnose.

```cmd admin
wusa.exe "C:\Temp\windows11.0-kb5044284-x64.msu" /quiet /norestart /log:"C:\Temp\kb5044284.evtx"
```

Wil je een `.cab`-pakket rechtstreeks via de servicing-stack installeren, gebruik dan `dism.exe`. Dit geeft directe voortgang in de console en werkt ook wanneer de Windows Update-service (`wuauserv`) is uitgeschakeld.

```cmd admin
dism.exe /Online /Add-Package /PackagePath:"C:\Temp\windows11.0-kb5044284-x64.cab" /NoRestart
```

Moet je een update verwijderen die problemen veroorzaakt, gebruik dan `wusa /uninstall` met alleen het numerieke KB-nummer (zonder de letters `KB`).

```cmd admin
wusa.exe /uninstall /kb:5044284 /quiet /norestart
```

Als `wusa` weigert of je exact wilt zien hoe het pakket heet in de Component Store, vraag je eerst de pakketnaam op met DISM en verwijder je het pakket gericht.

```cmd admin
dism.exe /Online /Get-Packages /Format:Table | findstr /i "5044284"
dism.exe /Online /Remove-Package /PackageName:Package_for_RollupFix~31bf3856ad364e35~amd64~~26100.2033.1.11 /NoRestart
```

## Voorbeeld

Hieronder zie je de uitvoer wanneer een `.cab`-update met DISM wordt geïnstalleerd en de melding dat een herstart nodig is om de installatie af te ronden.

```text output
Deployment Image Servicing and Management tool
Version: 10.0.26100.1150

Image Version: 10.0.26100.1742

Processing 1 of 1 - Adding package Package_for_RollupFix~31bf3856ad364e35~amd64~~26100.2033.1.11
[==========================100.0%==========================]
The operation completed successfully.
Restart Windows to complete this operation.
```

## Veelvoorkomende fouten

- **De letters `KB` opnemen bij `/kb:`**: `wusa /uninstall /kb:KB5044284` mislukt met een ongeldige parameter. Gebruik altijd alleen de cijfers (`/kb:5044284`).
- **Windows Update-service staat op Uitgeschakeld**: `wusa.exe` vereist dat `wuauserv` kan starten; anders faalt het met fout `0x80070422`. Gebruik in dat geval `dism /Online /Add-Package` op een `.cab`-bestand of schakel de service tijdelijk in.
- **Servicing Stack Update (SSU) ontbreekt**: bij oudere Windows 10-builds moet soms eerst een vereiste SSU worden geïnstalleerd voordat de cumulatieve update wordt geaccepteerd.
- **Onherroepelijke updates proberen te verwijderen**: bepaalde Servicing Stack Updates en gecombineerde SSU+LCU-pakketten zijn permanent gemarkeerd en kunnen niet worden verwijderd.

## Controle achteraf

Controleer na het herstarten van de client of het KB-nummer voorkomt in de geïnstalleerde updates en of de OS-buildnummering is opgehoogd.

```powershell safe
# Controleer geïnstalleerde hotfixes en het actuele buildnummer
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, Description, InstalledOn
(Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion") | Select-Object DisplayVersion, CurrentBuild, UBR
```

---
id: win-upd-microsoft-update-catalog-gebruiken
title: Specifieke cumulatieve updates en drivers vinden en verifiëren via de Microsoft Update Catalog
category: windows
subcategory: Windows 11 Beheer
description: Zoek en download gerichte Windows-updates en WHQL-drivers uit de Microsoft Update Catalog en controleer de integriteit met SHA-256 en Authenticode.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Windows Update, PowerShell]
tags: [microsoft update catalog, kb, cumulatieve update, drivers, sha256, authenticode, msu, cab]
wp: [B1-K1-W1, B1-K1-W3]
related: [win-upd-cab-msu-handmatig-installeren, windows-update-hotfix-wusa, windows-update-wushowhide-driverupdate-blokkeren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Microsoft Update Catalog (`https://www.catalog.update.microsoft.com`) is de officiële bibliotheek voor alle zelfstandige Windows-updates, out-of-band patches en door Microsoft ondertekende hardwarestuurprogramma's. Als beheerder gebruik je de catalogus wanneer een werkplek geen updates via WSUS of Windows Update binnenhaalt, wanneer je een specifieke driverversie zoekt via een Hardware-ID, of wanneer je een offline updatepakket wilt klaarzetten voor distributie.

## Belangrijkste onderdelen en parameters

In de catalogus staan per KB-nummer vaak tientallen varianten. Door vooraf de exacte systeemeigenschappen uit te lezen, voorkom je dat je de verkeerde architectuur of verkeerde updatetype downloadt.

| Kenmerk in Catalog | Betekenis | Waar let je op |
| --- | --- | --- |
| `x64-based Systems` | 64-bits Intel/AMD-processoren | Standaard voor vrijwel alle zakelijke Windows 10/11-clients |
| `ARM64-based Systems` | ARM-processoren (zoals Snapdragon) | Niet uitwisselbaar met `x64` |
| `Cumulative Update` | Reguliere maandelijkse cumulatieve update (LCU) | Bedoeld voor normale live Windows-installaties |
| `Dynamic Update` | Updates voor Setup en WinRE tijdens upgrades | Niet bedoeld voor reguliere patching via `wusa` |
| `Hardware-ID` (bijv. `PCI\VEN_8086&DEV_...`) | Unieke identificatie van een apparaat | Ideaal om exact de juiste WHQL-driver te vinden |

## Stappenplan en commando's

Bepaal eerst op de doelclient de exacte Windows-versie, architectuur en eventueel de Hardware-ID van een apparaat waarvoor je een driver zoekt.

```powershell safe
# Windows-versie, build en architectuur uitlezen
$cv = Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion"
[PSCustomObject]@{
    Product      = $cv.ProductName
    Versie       = $cv.DisplayVersion
    Build        = "$($cv.CurrentBuild).$($cv.UBR)"
    Architectuur = $env:PROCESSOR_ARCHITECTURE
}

# Hardware-ID van een specifiek apparaat (bijv. netwerkkaart) opvragen
Get-PnpDevice -Class Net -Status OK | Get-PnpDeviceProperty -KeyName "DEVPKEY_Device_HardwareIds" |
    Select-Object InstanceId, Data
```

Zoek vervolgens in de browser op `https://www.catalog.update.microsoft.com` op het KB-nummer (bijvoorbeeld `KB5044284`) of op de gevonden Hardware-ID. Klik op de titel van de update om de **Update Details** (inclusief ondersteunde producten, vervangende updates en bestandsgrootte) te controleren voordat je op **Download** klikt.

Controleer na het downloaden altijd de digitale handtekening en de SHA-256-hash van het `.msu`- of `.cab`-bestand in PowerShell.

```powershell safe
# Verifieer digitale Microsoft-handtekening en bereken SHA-256 hash
$bestand = "C:\Temp\windows11.0-kb5044284-x64.msu"
Get-AuthenticodeSignature -FilePath $bestand | Select-Object Status, StatusMessage, @{N='Signer';E={$_.SignerCertificate.Subject}}
Get-FileHash -Path $bestand -Algorithm SHA256
```

## Voorbeeld

Hieronder zie je de verificatie-uitvoer van een geldig, door Microsoft ondertekend `.msu`-pakket dat uit de Microsoft Update Catalog is gedownload.

```text output
Status StatusMessage           Signer
------ -------------           ------
Valid  Signature verified.     CN=Microsoft Corporation, O=Microsoft Corporation, L=Redmond, S=Washington, C=US

Algorithm       Hash                                                                   Path
---------       ----                                                                   ----
SHA256          4F8B9C12E3A7D56019B4C8E2F1A0D9C7E6B5A4F3C2D1E0B9A8C7F6E5D4C3B2A1       C:\Temp\windows11.0-kb5044284-x64.msu
```

## Veelvoorkomende fouten

- **Dynamic Update downloaden in plaats van Cumulative Update**: beide dragen vaak hetzelfde of een vergelijkbaar KB-nummer, maar een Dynamic Update is bedoeld voor installatiemedia (`Setup`) en installeert niet als reguliere patch.
- **Verkeerde Windows-versie kiezen**: een cumulatieve update voor Windows 11 23H2 werkt niet op Windows 11 24H2; Windows meldt dan *The update is not applicable to your computer*.
- **Onvolledige download zonder controle**: bij een afgebroken browserdownload is het `.msu`-bestand kleiner dan verwacht en faalt `Get-AuthenticodeSignature` met status `HashMismatch`.
- **Verouderde driver kiezen**: sorteer zoekresultaten op `Last Updated` en controleer in de details de exacte `Version` voordat je een driver-`.cab` downloadt.

## Controle achteraf

Controleer bij een gedownload driver-`.cab`-bestand de inhoud met `expand` voordat je het pakket uitpakt en importeert in de Driver Store.

```cmd safe
expand -D "C:\Temp\intel-net-driver.cab"
```

---
id: win-drv-driverquery-verouderde-drivers-vinden
title: Geïnstalleerde stuurprogramma's inventariseren en verouderde drivers vinden met driverquery
category: windows
subcategory: Apparaatbeheer en Intune
description: Inventariseer alle geladen en geïnstalleerde drivers inclusief datum, type en WHQL-ondertekening met driverquery om verouderde of problematische stuurprogramma's op te sporen.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Drivers, Opdrachtprompt]
tags: [driverquery, drivers, stuurprogramma, whql, ondertekening, troubleshooting, bsod, hvci]
wp: [B1-K1-W3, P2-K1-W2]
related: [systeeminformatie-drivers, apparaatbeheer-get-pnpdevice-driver-rollback, win-drv-driverstore-opschonen-pnputil]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verouderde of niet-ondertekende kernelstuurprogramma's zijn een veelvoorkomende oorzaak van blauwe schermen (BSOD), trage opstarttijden en blokkades bij het inschakelen van Windows 11 Geheugenintegriteit (HVCI / Core Isolation). Met het ingebouwde opdrachtregelprogramma `driverquery` maak je binnen enkele seconden een compleet overzicht van alle geregistreerde stuurprogramma's, inclusief koppelingsdatum (`Link Date`), uitvoeringsstatus, pad en digitale handtekening.

## Belangrijkste onderdelen en parameters

`driverquery.exe` werkt zowel in de Opdrachtprompt als in PowerShell en ondersteunt directe export naar CSV zodat je resultaten eenvoudig kunt filteren of sorteren.

| Parameter | Functie | Praktijkgebruik |
| --- | --- | --- |
| `/v` | Uitgebreide weergave (verbose) | Toont status, opstarttype, geheugengebruik, `Link Date` en bestandspad |
| `/si` | Toont informatie over digitale handtekeningen | Opsporen van niet-ondertekende (`FALSE`) drivers; niet te combineren met `/v` |
| `/fo <formaat>` | Uitvoerformaat: `TABLE`, `LIST` of `CSV` | Gebruik `/fo csv` om de uitvoer in PowerShell om te zetten met `ConvertFrom-Csv` |
| `/nh` | Verbergt kolomkoppen bij `TABLE` of `CSV` | Handig bij het samenvoegen van lijsten in scripts |
| `/s <systeem>` | Vraagt drivers op van een externe Windows-client | Vereist netwerktoegang en beheerrechten op de doelclient |

## Stappenplan en commando's

Start met een directe controle op niet-ondertekende stuurprogramma's op de client.

```cmd safe
driverquery /si | findstr /i "FALSE"
```

Om alle actieve kernel- en bestandssysteemdrivers te inspecteren op verouderde koppelingsdatums, converteer je de CSV-uitvoer van `driverquery /v` in PowerShell naar objecten en filter je op oudere datums of actieve status.

```powershell safe
# Alle actieve drivers inlezen en sorteren op koppelingsdatum (oudste eerst)
$drivers = driverquery.exe /v /fo csv | ConvertFrom-Csv
$drivers | Where-Object { $_.State -eq "Running" } |
    Select-Object "Module Name", "Display Name", "Driver Type", "Link Date", Path |
    Sort-Object { [datetime]::Parse($_."Link Date") } |
    Select-Object -First 15 | Format-Table -AutoSize
```

Wil je de volledige inventarisatie opslaan als rapport voor een ticket of audit, exporteer het overzicht dan rechtstreeks naar een CSV-bestand.

```cmd safe
driverquery /v /fo csv > C:\Temp\drivers-inventarisatie.csv
```

## Voorbeeld

Hieronder zie je een voorbeeld van de gesorteerde PowerShell-uitvoer waarbij een oud stuurprogramma van een derde partij direct opvalt tussen de reguliere Windows-drivers.

```text output
Module Name   Display Name                  Driver Type   Link Date             Path
-----------   ------------                  -----------   ---------             ----
oldvpnflt     Legacy VPN Filter Driver      Kernel        14-3-2017 11:22:05    C:\Windows\system32\drivers\oldvpnflt.sys
e1dexpress    Intel(R) Ethernet Connection  Kernel        18-6-2021 08:41:12    C:\Windows\system32\DriverStore\FileRepository\e1d68x64.inf_amd64_...\e1d68x64.sys
rt640x64      Realtek PCIe GbE Controller   Kernel        22-11-2023 15:09:44   C:\Windows\system32\drivers\rt640x64.sys
```

In dit voorbeeld is `oldvpnflt.sys` uit 2017 een duidelijke kandidaat voor update of verwijdering bij stabiliteits- of HVCI-problemen.

## Veelvoorkomende fouten

- **`/v` en `/si` tegelijk gebruiken**: `driverquery /v /si` geeft een syntaxfout. Voer beide controles altijd als twee losse commando's uit.
- **Taalafhankelijke kolomnamen in scripts**: op een Nederlandstalige Windows-installatie heten de CSV-kolommen van `driverquery` mogelijk anders dan op een Engelstalige installatie (bijvoorbeeld `Status` in plaats van `State`). Controleer eerst de kopregel met `driverquery /v /fo csv | Select-Object -First 1`.
- **Lege `Link Date` bij het parsen**: sommige virtuele of ingebouwde drivers hebben een lege `Link Date`, waardoor `[datetime]::Parse()` een fout geeft. Filter vooraf met `Where-Object { $_."Link Date" -ne "" }`.
- **Verwarring tussen `Stopped` en verwijderd**: een driver met status `Stopped` staat nog steeds geregistreerd op het systeem en kan bij het aansluiten van hardware weer laden.

## Controle achteraf

Controleer na het bijwerken of verwijderen van een verouderde driver opnieuw via `driverquery` en verifieer de nieuwe bestandsdatum en versie.

```powershell safe
# Specifieke driver opnieuw controleren na update
driverquery.exe /v /fo csv | ConvertFrom-Csv |
    Where-Object { $_."Module Name" -like "*e1d*" } |
    Select-Object "Module Name", State, "Link Date", Path
```

---
id: win-drv-driverstore-opschonen-pnputil
title: Oude en ongebruikte stuurprogramma's uit de Driver Store opruimen met pnputil
category: windows
subcategory: Opslag en Bestanden
description: Inventariseer en verwijder verouderde, ongebruikte OEM-stuurprogrammapakketten uit de Windows Driver Store (FileRepository) met pnputil om schijfruimte vrij te maken.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Drivers, PowerShell]
tags: [pnputil, driverstore, filerepository, drivers opschonen, schijfruimte, oem inf, windows beheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [pnputil-drivers-beheren-windows, win-drv-driverquery-verouderde-drivers-vinden, windows-update-vrije-schijfruimte]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke keer dat Windows Update of een fabrikantentool een nieuwe versie van een grafische driver, chipsetdriver of printerdriver installeert, wordt het volledige pakket opgeslagen in `C:\Windows\System32\DriverStore\FileRepository`. Oude versies worden niet altijd automatisch opgeruimd, waardoor deze map na verloop van tijd meerdere gigabytes in beslag kan nemen. Met `pnputil.exe` bekijk je welke OEM-stuurprogrammapakketten aanwezig zijn en verwijder je veilig de oude, ongebruikte versies zonder de map handmatig aan te raken.

## Belangrijkste onderdelen en parameters

Verwijder nooit handmatig mappen uit `FileRepository` via Verkenner; dat beschadigt de driverdatabase. Gebruik altijd `pnputil` zodat de registratie en het bestandssysteem synchroon blijven.

| Commando / Parameter | Functie | Veiligheid |
| --- | --- | --- |
| `pnputil /enum-drivers` | Toont alle derdepartij-stuurprogrammapakketten (`oem*.inf`) in de Driver Store | Alleen-lezen |
| `pnputil /enum-devices /connected` | Toont aangesloten apparaten en de gekoppelde driver-INF | Alleen-lezen |
| `pnputil /delete-driver oemXX.inf` | Verwijdert een pakket alleen als het niet door een apparaat wordt gebruikt | Veilig (weigert bij actief gebruik) |
| `pnputil /delete-driver oemXX.inf /uninstall` | De-installeert de driver ook van apparaten en verwijdert het pakket | Alleen gebruiken als apparaat weg mag |
| `pnputil /delete-driver oemXX.inf /force` | Forceert verwijdering zelfs bij gebruik | Risicovol; vermijd bij reguliere opschoning |

## Stappenplan en commando's

Meet eerst hoeveel schijfruimte `FileRepository` inneemt en zoek naar dubbele stuurprogramma's voor dezelfde hardwareklasse met PowerShell.

```powershell safe
# Huidige grootte van de Driver Store (FileRepository) meten
$grootte = (Get-ChildItem "C:\Windows\System32\DriverStore\FileRepository" -File -Recurse -ErrorAction SilentlyContinue |
    Measure-Object -Property Length -Sum).Sum
[PSCustomObject]@{
    Map       = "DriverStore\FileRepository"
    GrootteGB = [math]::Round($grootte / 1GB, 2)
}
```

Lijst daarna alle derde-partij drivers op en groepeer ze op `OriginalFileName` of `ClassName` om oudere versies te herkennen.

```powershell safe
# Alle OEM-drivers opvragen en groeperen op originele INF-naam
Get-WindowsDriver -Online | Sort-Object OriginalFileName, Version |
    Select-Object Driver, ClassName, ProviderName, Version, Date |
    Format-Table -AutoSize
```

Controleer met `pnputil /enum-drivers` welke `oem*.inf`-naam bij een verouderde driver hoort en verwijder deze veilig zonder `/force`. Windows blokkeert de verwijdering automatisch als een aangesloten apparaat de driver nog gebruikt.

```cmd admin
pnputil /enum-drivers /class Display
pnputil /delete-driver oem42.inf
```

## Voorbeeld

Hieronder zie je een voorbeeld waarbij twee versies van een grafische driver aanwezig zijn en de oudere versie (`oem42.inf`) succesvol wordt verwijderd.

```text output
Published Name:     oem42.inf
Original Name:      nv_dispi.inf
Provider Name:      NVIDIA
Class Name:         Display
Driver Version:     05/12/2024 31.0.15.5244

Published Name:     oem79.inf
Original Name:      nv_dispi.inf
Provider Name:      NVIDIA
Class Name:         Display
Driver Version:     10/01/2025 32.0.15.6603

Microsoft PnP Utility
Driver package deleted successfully.
```

## Veelvoorkomende fouten

- **Bestanden handmatig verwijderen uit `FileRepository`**: dit leidt tot kapotte PnP-installaties en DISM-fouten omdat de interne Driver Store-database dan niet meer klopt.
- **Onnodig `/force` toevoegen**: met `/force` kun je een actief gebruikte opslag- of netwerkdriver verwijderen, waardoor de client na een herstart mogelijk niet meer opstart of geen netwerk meer heeft.
- **Driver van een tijdelijk losgekoppeld apparaat verwijderen**: een dockingstation- of printerdriver lijkt ongebruikt als het apparaat niet is aangesloten. Verwijder daarom vooral oudere versies waarvan een nieuwere versie al aanwezig is.
- **Vergeten dat DISM ook een opschoonfunctie heeft**: gebruik `pnputil` voor specifieke oude OEM-drivers en `Schijfopruiming` (`cleanmgr`) voor algemene systeembestanden.

## Controle achteraf

Meet na het opschonen opnieuw de grootte van `FileRepository` en controleer in Apparaatbeheer of PowerShell dat alle apparaten foutloos werken.

```powershell safe
# Controleer of er apparaten met fouten zijn na het opschonen
Get-PnpDevice | Where-Object { $_.Status -ne "OK" -and $_.Present -eq $true } |
    Select-Object Class, FriendlyName, Status, InstanceId
```

---
id: win-drv-dch-drivers-windows-11-model
title: Het moderne Windows DCH-stuurprogrammamodel (Declarative, Componentized, Hardware Support Apps)
category: windows
subcategory: Apparaatbeheer en Intune
description: Begrijp hoe het Windows 11 DCH-stuurprogrammamodel werkt, wat het verschil is met legacy-drivers en hoe je DCH-componenten op een client herkent.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Drivers, Windows 11]
tags: [dch, drivers, windows 11, hsa, hardware support app, extension inf, pnputil, apparaatbeheer]
wp: [B1-K1-W1, P2-K1-W2]
related: [pnputil-drivers-beheren-windows, apparaatbeheer-get-pnpdevice-driver-rollback, win-drv-driverstore-opschonen-pnputil]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Windows 10 (vanaf versie 1809) en verplicht in Windows 11 gebruikt Microsoft het DCH-stuurprogrammamodel. Beheerders merken dit in de praktijk doordat stuurprogramma's en bijbehorende beheerapps (zoals Intel Graphics Command Center of Realtek Audio Console) gescheiden worden geleverd via Windows Update en de Microsoft Store. Inzicht in het DCH-model helpt bij het oplossen van driverconflicten, het beheren van Windows Update for Business en het voorkomen van mislukte driverinstallaties.

## Belangrijkste onderdelen en parameters

DCH staat voor **Declarative**, **Componentized** en **Hardware Support Apps**. Het model vervangt de oude monolithische driverpakketten die via eigen `.exe`-installers bestanden door heel Windows verspreidden.

| Onderdeel | Betekenis | Praktische impact voor beheer |
| --- | --- | --- |
| **Declarative (D)** | Installatie verloopt volledig via INF-instructies zonder eigen co-installers of DLL-scripts | Betrouwbaardere upgrades, minder registervervuiling en betere isolatie |
| **Componentized (C)** | Opgesplitst in een **Base Driver** (generiek) en **Extension INF** (OEM-specifiek) | Fabrikanten (Dell, HP, Lenovo) passen instellingen aan zonder de basisdriver te herschrijven |
| **Hardware Support App (H)** | De gebruikersinterface is een losse UWP/Store-app gekoppeld aan de driver | Gebruikersinterface wordt apart bijgewerkt via de Microsoft Store of Intune |
| **Legacy / Standard Driver** | Oud model met co-installers en gebundelde Win32-configuratietools | Niet meer WHQL-gecertificeerd voor Windows 11 en conflicteert vaak met DCH-updates |

## Stappenplan en commando's

Je kunt op een Windows 11-client direct controleren welke Extension-drivers en Software Components bij een apparaat horen met `pnputil` en PowerShell.

```cmd safe
pnputil /enum-drivers /class Extension
pnputil /enum-drivers /class SoftwareComponent
```

Met PowerShell vraag je de actieve softwarecomponenten op die door DCH-drivers zijn geregistreerd (deze vormen de brug tussen de kerneldriver en de Hardware Support App).

```powershell safe
# Bekijk geregistreerde DCH SoftwareComponents op de client
Get-PnpDevice -Class SoftwareComponent -Status OK |
    Select-Object FriendlyName, Manufacturer, InstanceId |
    Sort-Object FriendlyName | Format-Table -AutoSize
```

Wil je bij een specifieke driver (zoals de videokaart) controleren welke bijbehorende INF-extensies actief zijn, gebruik dan `Get-PnpDeviceProperty`.

```powershell safe
# Controleer de actieve driver-INF en gekoppelde extensies van de videoadapter
$gpu = Get-PnpDevice -Class Display -Status OK | Select-Object -First 1
Get-PnpDeviceProperty -InstanceId $gpu.InstanceId -KeyName "DEVPKEY_Device_DriverInfPath", "DEVPKEY_Device_DriverVersion" |
    Select-Object KeyName, Data
```

## Voorbeeld

Hieronder zie je een voorbeeld van actieve `SoftwareComponent`-apparaten op een zakelijke Windows 11-laptop met DCH-drivers voor audio en grafische hardware.

```text output
FriendlyName                                          Manufacturer            InstanceId
------------                                          ------------            ----------
Intel(R) Graphics Command Center                      Intel Corporation       SWD\DRIVERENUM\{...}
Realtek Audio Effects Component                       Realtek                 SWD\DRIVERENUM\{...}
Realtek Audio Universal Service                       Realtek                 SWD\DRIVERENUM\{...}
```

Wanneer een gebruiker klaagt dat de Realtek Audio Console ontbreekt na een herinstallatie, betekent dit meestal niet dat de geluidsdriver ontbreekt, maar dat de bijbehorende Hardware Support App (HSA) uit de Microsoft Store nog niet is geïnstalleerd of wordt geblokkeerd door beleid.

## Veelvoorkomende fouten

- **Legacy- en DCH-drivers door elkaar installeren**: een oude niet-DCH-installer proberen te draaien op een systeem met een actieve DCH-driver resulteert vaak in de melding dat het stuurprogramma niet compatibel is. Verwijder eerst de oude variant volledig of gebruik uitsluitend DCH-pakketten.
- **Microsoft Store volledig blokkeren zonder alternatief**: als de Microsoft Store is geblokkeerd via GPO of Intune, kunnen Hardware Support Apps (zoals audio- of touchscreenpanelen) niet automatisch worden gedownload. Distribueer benodigde HSA's in dat geval via Intune (Microsoft Store app nieuw) of offline pakketten.
- **Alleen de Base Driver uitrollen zonder OEM Extension INF**: op zakelijke laptops kunnen speciale sneltoetsen, energieprofielen of audio-instellingen ontbreken als de OEM-extensie-INF van de laptopfabrikant ontbreekt.

## Controle achteraf

Controleer of zowel de basisdriver als de bijbehorende extensies en softwarecomponenten zonder waarschuwingen actief zijn.

```powershell safe
# Controleer op fouten binnen Display, Media, Extension en SoftwareComponent
Get-PnpDevice -Class Display, Media, SoftwareComponent |
    Where-Object { $_.Status -ne "OK" } |
    Select-Object Class, FriendlyName, Status
```

---
id: win-upd-feature-update-enablement-package
title: Verschil tussen een volledige Feature Update en een Enablement Package (eKB) in Windows 11
category: windows
subcategory: Windows 11 Beheer
description: Begrijp het technische verschil tussen een volledige Windows 11 Feature Update (OS-swap) en een snel Enablement Package (eKB) voor planning en uitrol.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Windows Update, Windows 11]
tags: [feature update, enablement package, ekb, windows 11, 23h2, 24h2, servicing, os upgrade]
wp: [B1-K1-W1, B1-K2-W2]
related: [windows-powershell-get-hotfix-updatehistorie-client, win-upd-cab-msu-handmatig-installeren, win-upd-in-place-repair-upgrade-iso]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Jaarlijkse Windows 11-versie-upgrades gedragen zich niet altijd hetzelfde. De ene keer duurt een upgrade naar een nieuwe versie slechts enkele minuten met één herstart, terwijl een andere upgrade ruim een halfuur kost, meerdere gigabytes downloadt en een map `C:\Windows.old` aanmaakt. Dat verschil komt door het onderscheid tussen een **Enablement Package (eKB)** en een **volledige Feature Update (OS-swap)**. Voor werkplekbeheerders is dit cruciaal bij het plannen van onderhoudsvensters, schijfruimte-eisen en uitrol via Intune of WSUS.

## Belangrijkste onderdelen en parameters

Beide methoden verhogen de Windows-versie en verlengen de ondersteuningstermijn, maar technisch werken ze fundamenteel anders.

| Eigenschap | Enablement Package (eKB) | Volledige Feature Update (OS-swap) |
| --- | --- | --- |
| **Technisch principe** | Activeert functies die al slapend aanwezig zijn in de gedeelde codebasis | Vervangt de volledige Windows-installatie door een nieuwe OS-build |
| **Voorbeeld Windows 11** | Windows 11 22H2 (build 22621) naar 23H2 (build 22631) | Windows 11 23H2 (build 22631) naar 24H2 (build 26100) |
| **Downloadgrootte** | Enkele honderden KB (mits recente maandelijkse update aanwezig is) | Circa 3 tot 6 GB |
| **Downtime / installatietijd** | 2 tot 5 minuten met één herstart | 20 tot 60 minuten met meerdere herstarts |
| **Benodigde vrije schijfruimte** | Minimaal (vergelijkbaar met maandelijkse patch) | Minimaal 15 tot 25 GB (voor `Windows.old` en staging) |
| **Terugdraaien (Rollback)** | Verwijderen van het KB-pakket (indien niet permanent gemaakt) | Windows-terugdraaiactie via `Windows.old` (standaard 10 dagen) |

## Stappenplan en commando's

Controleer op een client de huidige `DisplayVersion`, het `CurrentBuild`-nummer en de `UBR` (Update Build Revision) om te bepalen op welke servicing-branch de werkplek zit.

```powershell safe
# Actuele Windows 11 versie, build en UBR uitlezen
$reg = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion"
[PSCustomObject]@{
    Editie         = $reg.EditionID
    DisplayVersion = $reg.DisplayVersion
    CurrentBuild   = $reg.CurrentBuild
    UBR            = $reg.UBR
    InstallDate    = [DateTimeOffset]::FromUnixTimeSeconds($reg.InstallDate).LocalDateTime
}
```

Controleer of er een `Windows.old`-map aanwezig is (kenmerk van een recente volledige OS-swap) en bekijk welke pakketten recent zijn geïnstalleerd.

```powershell safe
# Controleren op Windows.old en recente hotfixes
Test-Path -Path "C:\Windows.old"
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 8 HotFixID, Description, InstalledOn
```

## Voorbeeld

Hieronder zie je het verschil in uitvoer tussen een systeem dat via een Enablement Package naar 23H2 is gegaan (build `22631`, oorspronkelijke `InstallDate` blijft vaak ongewijzigd of dicht bij 22H2) en een systeem op 24H2 (nieuwe build `26100`).

```text output
Editie         : Professional
DisplayVersion : 24H2
CurrentBuild   : 26100
UBR            : 2033
InstallDate    : 12-11-2026 14:18:09

True
```

Omdat `Test-Path "C:\Windows.old"` hier `True` teruggeeft en de build `26100` is, is duidelijk dat deze werkplek een volledige OS-swap heeft doorlopen.

## Veelvoorkomende fouten

- **Aannemen dat elke jaarlijkse upgrade een snelle eKB is**: wanneer Microsoft een nieuwe platformrelease uitbrengt (zoals 24H2), is altijd een volledige OS-swap nodig met strengere eisen voor vrije schijfruimte en compatibiliteitscontroles (safeguard holds).
- **Vergeten dat een eKB een minimale cumulatieve update vereist**: een Enablement Package installeert niet als de client achterloopt met maandelijkse updates; de slapende code moet eerst via een recente LCU zijn binnengekomen.
- **Te weinig vrije schijfruimte voor een OS-swap**: op laptops met een bijna volle 256 GB SSD mislukken volledige Feature Updates vaak met fout `0x80070070`. Ruim vooraf tijdelijke bestanden en oude drivers op.

## Controle achteraf

Verifieer na de upgrade dat de gewenste `DisplayVersion` actief is en controleer in Windows Update of de nieuwe maandelijkse updates voor die versie zonder fouten worden aangeboden.

```powershell safe
# Snelle versiecontrole en controle op openstaande reboot
(Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion").DisplayVersion
Test-Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending"
```

---
id: win-upd-in-place-repair-upgrade-iso
title: Beschadigde Windows 11-installatie herstellen met een in-place repair upgrade via ISO
category: windows
subcategory: Diagnostiek en Herstel
description: Herstel een ernstig beschadigde Windows 11-installatie met een in-place repair upgrade vanaf een lokale ISO met behoud van geïnstalleerde apps, instellingen en gebruikersbestanden.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows 11, Herstel]
tags: [in-place upgrade, repair upgrade, windows 11, iso, setup.exe, herstel, troubleshooting, bitlocker]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-upd-dism-restorehealth-lokale-wim-bron, windows-update-vrije-schijfruimte, windows-bitlocker-schijfversleuteling]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Windows 11 hardnekkige problemen vertoont — zoals een blijvend kapotte Windows Update, niet-werkende ingebouwde apps (Startmenu, Instellingen, Microsoft Store) of onherstelbare fouten na `DISM /RestoreHealth` en `sfc /scannow` — is een volledige herinstallatie vaak tijdrovend. Met een **in-place repair upgrade** installeer je Windows 11 over de bestaande installatie heen vanaf een lokale ISO. Alle systeembestanden en Windows-componenten worden vernieuwd, terwijl gebruikersprofielen, bestanden en zakelijke applicaties behouden blijven.

## Belangrijkste onderdelen en parameters

Een in-place upgrade start je altijd **vanuit het draaiende Windows-systeem** (dus niet door op te starten vanaf USB). Voor een succesvolle uitvoering met behoud van apps gelden strikte voorwaarden.

| Voorwaarde / Parameter | Vereiste | Reden |
| --- | --- | --- |
| **Versie en taal van ISO** | Gelijk aan of nieuwer dan huidige Windows-versie; identieke basistaal | Bij een afwijkende taal of oudere build is de optie *Persoonlijke bestanden en apps behouden* uitgegrijsd |
| **Vrije schijfruimte op `C:`** | Minimaal 20 tot 25 GB vrij | Nodig voor installatiebestanden, staging en `C:\Windows.old` |
| **BitLocker-status** | Gezond en herstelsleutel veiliggesteld (in Entra ID / AD) | Voorkomt dat de werkplek onverwacht om een herstelsleutel vraagt |
| `/auto upgrade` | `setup.exe`-parameter voor automatische upgrade met behoud van apps | Handig voor gestandaardiseerde herstelacties |
| `/dynamicupdate disable` | Slaat het downloaden van extra setup-updates over | Versnelt herstel en voorkomt vastlopers bij offline of WSUS-clients |

## Stappenplan en commando's

Controleer eerst de vrije schijfruimte, de huidige Windows-versie/taal en de BitLocker-status voordat je begint.

```powershell safe
# Controleer vrije schijfruimte op C:, Windows-versie en systeemtaal
Get-PSDrive C | Select-Object Name, @{N='VrijGB';E={[math]::Round($_.Free / 1GB, 2)}}
$cv = Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion"
[PSCustomObject]@{
    Editie         = $cv.EditionID
    DisplayVersion = $cv.DisplayVersion
    Build          = $cv.CurrentBuild
    Systeemtaal    = (Get-WinSystemLocale).Name
}
Get-BitLockerVolume -MountPoint "C:" | Select-Object MountPoint, ProtectionStatus, EncryptionPercentage
```

Koppel vervolgens de geverifieerde Windows 11 ISO-afbeelding en start `setup.exe` vanuit de gekoppelde schijf.

```powershell change admin
# Koppel de Windows 11 ISO en start de in-place repair upgrade
$iso = Mount-DiskImage -ImagePath "C:\Temp\Win11_24H2_Dutch_x64.iso" -PassThru
$drive = ($iso | Get-Volume).DriveLetter
Write-Output "Setup starten vanaf ${drive}:\setup.exe"

# Interactieve start (kies zelf 'Persoonlijke bestanden en apps behouden')
Start-Process -FilePath "${drive}:\setup.exe" -ArgumentList "/dynamicupdate disable"
```

Volg de wizard, kies bij *Kies wat u wilt behouden* expliciet voor **Persoonlijke bestanden en apps behouden**, en laat de client tijdens het proces enkele keren herstarten.

## Voorbeeld

Hieronder zie je de voorcontrole-uitvoer op een gezonde voorbereide Windows 11-werkplek voordat `setup.exe` wordt gestart.

```text output
Name VrijGB
---- ------
C     64.18

Editie         : Enterprise
DisplayVersion : 24H2
Build          : 26100
Systeemtaal    : nl-NL

MountPoint ProtectionStatus EncryptionPercentage
---------- ---------------- --------------------
C:         On                                100
```

Met ruim 64 GB vrije ruimte en exact de juiste `nl-NL` 24H2 ISO kan de in-place repair upgrade veilig met behoud van apps en bestanden worden uitgevoerd.

## Veelvoorkomende fouten

- **Optie *Persoonlijke bestanden en apps behouden* is uitgegrijsd**: bijna altijd veroorzaakt door een taalverschil (bijv. een `en-US` ISO op een `nl-NL` basisinstallatie) of een oudere ISO-versie dan het geïnstalleerde systeem.
- **Opstarten vanaf de ISO/USB in plaats van vanuit Windows**: vanuit WinPE/bootmedia is een in-place upgrade met behoud van apps niet mogelijk; dan wordt alleen een schone installatie aangeboden.
- **Beveiligingssoftware van derden blokkeert de upgrade**: antivirus- of DLP-drivers kunnen tijdens de migratiefase fouten (`0xC1900101`) veroorzaken. Pauzeer of verwijder deze tijdelijk volgens bedrijfsbeleid als de upgrade terugdraait.
- **Vergeten na afloop Windows Update te draaien**: de ISO kan enkele maanden oud zijn. Installeer direct na de repair upgrade de nieuwste cumulatieve beveiligingsupdates.

## Controle achteraf

Controleer na het voltooien van de repair upgrade de systeemintegriteit en voer direct een Windows Update-scan uit om op het laatste patchniveau te komen.

```powershell safe
# Controleer Windows-versie en eventuele mislukte services na herstel
Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion" | Select-Object DisplayVersion, CurrentBuild, UBR
Get-Service wuauserv, bits, TrustedInstaller | Select-Object Name, Status, StartType
```

---
id: win-upd-bios-uefi-capsule-updates-windows
title: Firmware- en BIOS-updates via Windows Update (UEFI Capsule Updates) en BitLocker-beheer
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp hoe UEFI Capsule Updates BIOS- en systeemfirmware via Windows Update installeren en hoe je BitLocker-herstelmeldingen voorkomt.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, UEFI, BitLocker, Windows Update]
tags: [uefi, bios, firmware, capsule update, bitlocker, tpm, pcr, windows update]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-bitlocker-schijfversleuteling, windows-update-wushowhide-driverupdate-blokkeren, apparaatbeheer-get-pnpdevice-driver-rollback]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne zakelijke laptops en desktops (zoals Dell, HP, Lenovo en Surface) ontvangen BIOS- en UEFI-firmware-updates niet alleen via losse fabrikantentools, maar ook automatisch via Windows Update als **UEFI Capsule Updates**. Dit verhoogt de beveiliging tegen firmwarekwetsbaarheden, maar brengt één belangrijk aandachtspunt mee: een firmware-update wijzigt de TPM-metingen (PCR-waarden) tijdens het opstarten. Zonder correcte BitLocker-suspensie vraagt het apparaat na de herstart om de 48-cijferige BitLocker-herstelsleutel.

## Belangrijkste onderdelen en parameters

Windows herkent ondersteunde firmware-onderdelen via de **ESRT** (EFI System Resource Table) van het moederbord en toont deze in Apparaatbeheer onder de categorie **Firmware**.

| Onderdeel | Functie | Aandachtspunt bij beheer |
| --- | --- | --- |
| **UEFI Capsule Update** | Gestandaardiseerd pakket dat Windows voorbereidt en door de UEFI-firmware laat flashen bij de herstart | Vereist aangesloten netvoeding en voldoende acculading op laptops |
| **Apparaatbeheer > Firmware** | Toont `System Firmware` en subcomponenten met huidige firmwareversie | Statuscode of uitroepteken wijst op een mislukte of wachtende capsule-update |
| **BitLocker Auto-Suspend** | Windows pauzeert BitLocker automatisch voor één herstart bij beheerde Windows Update-firmware | Werkt alleen betrouwbaar bij ondersteunde UEFI-capsule-updates; bij handmatige OEM-updaters zelf pauzeren |
| **PCR-registers (TPM)** | Cryptografische hashes van UEFI-code en Secure Boot-configuratie | Verandering van PCR 0, 2 of 7 zonder suspensie triggert BitLocker Recovery |

## Stappenplan en commando's

Controleer eerst de huidige BIOS/UEFI-versie, de geregistreerde firmware-apparaten in Windows en de actuele BitLocker-status.

```powershell safe
# Huidige BIOS-versie en fabrikantgegevens uitlezen
Get-CimInstance -ClassName Win32_BIOS |
    Select-Object Manufacturer, SMBIOSBIOSVersion, ReleaseDate

# Firmware-apparaten (ESRT) in Apparaatbeheer controleren
Get-PnpDevice -Class Firmware | Select-Object FriendlyName, Status, InstanceId
```

Controleer voordat je een firmware-update handmatig of via Windows Update doorvoert altijd of de BitLocker-herstelsleutel veilig staat opgeslagen en pauzeer BitLocker zo nodig preventief voor één herstart.

```powershell change admin
# Controleer BitLocker-status en KeyProtectors (RecoveryPassword aanwezig?)
Get-BitLockerVolume -MountPoint "C:" | Select-Object MountPoint, ProtectionStatus, KeyProtector

# Pauzeer BitLocker preventief voor 1 herstart bij handmatige firmware-update
Suspend-BitLocker -MountPoint "C:" -RebootCount 1
```

Wil je in een zakelijke omgeving voorkomen dat eindgebruikers ongepland firmware-updates via Windows Update krijgen (bijvoorbeeld omdat je BIOS-updates centraal beheert met Dell Command Update of HP Image Assistant), dan kun je in UEFI de optie **UEFI Capsule Firmware Updates** uitschakelen of driverupdates via Windows Update for Business-beleid scheiden.

## Voorbeeld

Hieronder zie je de uitvoer van een zakelijke laptop waarop `System Firmware` via ESRT zichtbaar is en BitLocker gecontroleerd wordt voorafgaand aan een update.

```text output
Manufacturer      : Dell Inc.
SMBIOSBIOSVersion : 1.18.0
ReleaseDate       : 18-9-2026 02:00:00

FriendlyName       Status InstanceId
------------       ------ ----------
System Firmware    OK     UEFI\RES_{8A2B3C4D-1122-3344-5566-778899AABBCC}\0

MountPoint ProtectionStatus KeyProtector
---------- ---------------- ------------
C:         On               {Tpm, RecoveryPassword}
```

## Veelvoorkomende fouten

- **BitLocker Recovery-scherm na een BIOS-update**: treedt op wanneer een firmware-update buiten Windows Update om is gestart zonder `Suspend-BitLocker`, of wanneer de laptop tijdens de update twee keer herstart terwijl `-RebootCount 1` was gebruikt.
- **Laptop niet op netstroom tijdens capsule-update**: de UEFI-firmware weigert het flashen als de accu te leeg is of de oplader ontbreekt. In Apparaatbeheer verschijnt dan een waarschuwing bij `System Firmware` totdat de laptop aan de stroom opnieuw opstart.
- **Geen herstelsleutel in Entra ID of Active Directory**: controleer altijd eerst of een `RecoveryPassword`-protector bestaat en is geback-upt voordat je een firmware-update uitvoert.
- **Rollback proberen via Apparaatbeheer**: een geïnstalleerde BIOS-capsule-update kan in de regel niet via *Vorig stuurprogramma* in Apparaatbeheer worden teruggedraaid; een BIOS-downgrade is vaak geblokkeerd door UEFI-beveiligingsbeleid.

## Controle achteraf

Verifieer na de herstart dat de nieuwe BIOS-versie actief is, `System Firmware` status `OK` heeft en BitLocker weer volledig op `On` staat.

```powershell safe
# Verifieer nieuwe BIOS-versie, firmwarestatus en hervatte BitLocker-beveiliging
Get-CimInstance -ClassName Win32_BIOS | Select-Object SMBIOSBIOSVersion, ReleaseDate
Get-PnpDevice -Class Firmware | Select-Object FriendlyName, Status
Get-BitLockerVolume -MountPoint "C:" | Select-Object MountPoint, ProtectionStatus
```
