---
id: win-file-smb-mapping-persistent-net-use
title: Netwerkshares permanent of tijdelijk koppelen met New-PSDrive, New-SmbMapping en net use
category: windows
subcategory: Opslag en Bestanden
description: Koppel SMB-netwerkshares tijdelijk of blijvend als stationsletter op een Windows-client met net use, New-SmbMapping of New-PSDrive en voorkom sessieproblemen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, SMB, PowerShell, CMD]
tags: [net-use, new-smbmapping, new-psdrive, netwerkshare, stationsletter, persistent, smb, drive-mapping, opslag]
wp: [B1-K1-W3, P2-K1-W2]
related: [netwerkshares-net-use-smbshare, windows-powershell-get-smbconnection-share-diagnose, win-file-subst-virtuele-stationsletter]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op zakelijke Windows-werkstations moeten gedeelde netwerkmappen vaak beschikbaar zijn onder een vaste stationsletter, zoals `P:` voor projecten of `S:` voor afdelingsdocumenten. Soms wil je een koppeling alleen voor de huidige sessie gebruiken (bijvoorbeeld tijdens een eenmalige migratie) en in andere gevallen moet de stationsletter na elke herstart automatisch terugkomen. Met `net use`, `New-SmbMapping` en `New-PSDrive` leg je deze koppelingen scriptbaar en herhaalbaar vast.

## Belangrijkste onderdelen en parameters

Elke methode heeft eigen voordelen en gedragsregels rond zichtbaarheid in Windows Verkenner en herstel na opnieuw opstarten.

| Methode | Parameter voor blijvend | Zichtbaar in Verkenner | Kenmerk |
| --- | --- | --- | --- |
| `net use` | `/persistent:yes` | Ja | Klassieke CLI, werkt in CMD, PowerShell en logon-scripts |
| `New-SmbMapping` | `-Persistent $true` | Ja | Moderne PowerShell-cmdlet uit de `SmbShare`-module |
| `New-PSDrive` | `-Persist` (met `-Scope Global`) | Alleen met `-Persist` | Zonder `-Persist` alleen beschikbaar binnen de PowerShell-sessie |
| `Remove-SmbMapping` | `-Force` | Verwijdert koppeling | Schoont blijvende en tijdelijke SMB-koppelingen op |

Let op bij `New-PSDrive`: gebruik je deze cmdlet vanuit een functie of script zonder `-Scope Global`, dan verdwijnt de koppeling zodra het script eindigt, tenzij je `-Persist` en `-Scope Global` combineert.

## Stappenplan en commando's

Koppel een netwerkshare permanent met `New-SmbMapping` zodat de stationsletter na een herstart automatisch wordt hersteld.

```powershell change admin
# Permanente netwerkshare koppelen als P:
New-SmbMapping -LocalPath "P:" -RemotePath "\\filesrv01.corp.local\Projecten" -Persistent $true
```

Gebruik `New-PSDrive` wanneer je binnen PowerShell-scripts werkt en de koppeling ook in Verkenner wilt tonen.

```powershell safe
# Permanente stationsletter aanmaken met New-PSDrive
New-PSDrive -Name "S" -PSProvider FileSystem -Root "\\filesrv01.corp.local\Afdeling" -Persist -Scope Global
```

Voor klassieke batchscripts of snelle helpdeskacties gebruik je `net use` met `/persistent:yes` (blijvend) of `/persistent:no` (tijdelijk).

```cmd safe
net use P: \\filesrv01.corp.local\Projecten /persistent:yes
net use T: \\filesrv01.corp.local\Temp /persistent:no
```

Wil je een bestaande koppeling netjes verwijderen voordat je dezelfde stationsletter opnieuw toewijst, gebruik dan `Remove-SmbMapping` of `net use /delete`.

```powershell safe
# Specifieke stationsletter ontkoppelen
Remove-SmbMapping -LocalPath "T:" -Force
```

## Voorbeeld

Hieronder zie je de uitvoer na het koppelen van twee shares en het opvragen van het overzicht met `Get-SmbMapping`.

```text output
Status      Local Path Remote Path
------      ---------- -----------
OK          P:         \\filesrv01.corp.local\Projecten
OK          S:         \\filesrv01.corp.local\Afdeling
Unavailable Z:         \\oudesrv01.corp.local\Archief
```

De status `Unavailable` op `Z:` geeft aan dat de oude server niet bereikbaar is of niet meer bestaat. Verwijder deze verouderde koppeling om vertraging bij het openen van Verkenner te voorkomen.

## Veelvoorkomende fouten

- **Koppeling onzichtbaar in Verkenner door UAC-sessiescheiding**: een stationsletter die je aanmaakt in een verhoogde administrator-terminal is niet zichtbaar in de standaard gebruikerssessie van Verkenner. Voer koppelingen voor de eindgebruiker uit in een normale (niet-verhoogde) sessie.
- **Systeemfout 1219 (meerdere verbindingen naar dezelfde server)**: Windows staat niet toe om tegelijk met twee verschillende gebruikersaccounts verbinding te maken met dezelfde servernaam. Sluit eerst bestaande sessies met `net use \\filesrv01.corp.local /delete`.
- **Stationsletter is al bezet**: wanneer een USB-stick of andere share de letter al gebruikt, faalt de koppeling. Controleer vooraf vrije letters met `Get-PSDrive -PSProvider FileSystem`.
- **`New-PSDrive` zonder `-Persist` gebruiken**: zonder `-Persist` bestaat de schijf alleen in PowerShell en zien gebruikers of Office-applicaties de stationsletter niet.

## Controle achteraf

Controleer of de koppelingen actief zijn en schrijf- of leesrechten werken op het gekoppelde pad.

```powershell safe
# Actieve SMB-koppelingen en verbindingen controleren
Get-SmbMapping | Format-Table Status, LocalPath, RemotePath -AutoSize
Test-Path "P:\"
```

---
id: win-file-offline-files-csc-cache-resetten
title: Beschadigde Offline Files-cache (C:\Windows\CSC) op een Windows-client veilig resetten
category: windows
subcategory: Diagnostiek en Herstel
description: Reset een corrupte Client-Side Caching (CSC) database voor Offline Files veilig via het register zonder handmatig systeembestanden te forceren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, SMB, Offline Files, Register]
tags: [offline-files, csc, sync-center, formatdatabase, cache-reset, netwerkshare, troubleshooting, register, cscservice]
wp: [B1-K2-W2, P2-K1-W2]
related: [offline-files-csc-sync-center-concept, windows-netwerkshare-offline-beschikbaarheid-beheren, win-file-smb-mapping-persistent-net-use]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Offline Files (Client-Side Caching, afgekort CSC) slaat gekoppelde netwerkbestanden lokaal op in `C:\Windows\CSC` zodat gebruikers ook zonder netwerkverbinding kunnen doorwerken. Wanneer deze database beschadigd raakt, ontstaan hardnekkige synchronisatieconflicten, foutmeldingen over toegang geweigerd of shares die permanent op "Offline" blijven staan. Omdat `C:\Windows\CSC` streng beveiligd is door het `SYSTEM`-account, moet je de map nooit handmatig proberen te verwijderen, maar de cache netjes door Windows zelf laten herinitialiseren via de registerwaarde `FormatDatabase`.

## Belangrijkste onderdelen en parameters

Windows leest tijdens het opstarten de CSC-parameters in het register. Als `FormatDatabase` op `1` staat, wist het besturingssysteem de lokale cache tijdens de bootfase en bouwt een schone database op.

| Onderdeel | Pad of waarde | Functie |
| --- | --- | --- |
| Cachemap | `C:\Windows\CSC` | Versleutelde en beveiligde lokale opslag van offline bestanden |
| Service | `CscService` | Windows-service voor Offline Files |
| Registersleutel | `HKLM\SYSTEM\CurrentControlSet\Services\CSC\Parameters` | Configuratiesleutel voor de CSC-driver |
| Registerwaarde | `FormatDatabase` (`REG_DWORD` = `1`) | Geeft Windows opdracht de CSC-database bij de volgende herstart te resetten |

**Waarschuwing vooraf**: een reset van de CSC-cache verwijdert alle lokaal gewijzigde bestanden die nog niet met de server zijn gesynchroniseerd. Stel niet-gesynchroniseerde bestanden eerst veilig op een lokale map (zoals `C:\Temp\Backup`) voordat je doorgaat.

## Stappenplan en commando's

Controleer eerst de status van de Offline Files-service en of er nog openstaande wijzigingen zijn via Synchronisatiecentrum (`mobsync.exe`).

```powershell safe
# Status van CscService en huidige CSC-parameters controleren
Get-Service -Name CscService
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\CSC\Parameters" -ErrorAction SilentlyContinue
```

Maak daarna de registersleutel `Parameters` aan (als deze nog niet bestaat) en stel `FormatDatabase` in op `1`.

```powershell change admin
# Registerwaarde instellen om de CSC-database bij herstart te resetten
$cscPad = "HKLM:\SYSTEM\CurrentControlSet\Services\CSC\Parameters"
if (-not (Test-Path $cscPad)) {
    New-Item -Path $cscPad -Force | Out-Null
}
New-ItemProperty -Path $cscPad -Name "FormatDatabase" -Value 1 -PropertyType DWord -Force
```

Herstart de Windows-client zodat de CSC-driver de database tijdens het opstarten kan formatteren.

```powershell change admin
# Werkstation herstarten om de reset uit te voeren
Restart-Computer -Confirm
```

## Voorbeeld

Hieronder zie je de uitvoer bij het aanmaken van de registerwaarde in een verhoogde PowerShell-sessie.

```text output
FormatDatabase : 1
PSPath         : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Services\CSC\Parameters
PSParentPath   : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Services\CSC
PSChildName    : Parameters
PSDrive        : HKLM
PSProvider     : Microsoft.PowerShell.Core\Registry
```

Na de herstart verwijdert Windows de waarde `FormatDatabase` automatisch uit het register als bevestiging dat de database opnieuw is opgebouwd.

## Veelvoorkomende fouten

- **Niet-gesynchroniseerde bestanden vergeten te back-uppen**: na de reset is alle lokale cache-inhoud verdwenen. Controleer altijd eerst in Synchronisatiecentrum of er nog offline bewerkte bestanden wachten op upload.
- **Eigenaar van `C:\Windows\CSC` handmatig overnemen**: het forceren van `takeown` en `icacls` op `C:\Windows\CSC` breekt de standaard NTFS-beveiliging en zorgt dat `CscService` niet meer wil starten.
- **Verkeerde waarde-indeling gebruiken**: `FormatDatabase` moet een `REG_DWORD` zijn, geen `REG_SZ` (tekenreeks). Een tekenreeks wordt door de driver genegeerd.
- **Vergeten volledig opnieuw op te starten**: snel opstarten (Fast Startup) bij afsluiten en weer aanzetten voert soms geen volledige kernel-initialisatie uit. Gebruik daarom altijd expliciet *Opnieuw opstarten* (`Restart-Computer`).

## Controle achteraf

Controleer na het herstarten of `FormatDatabase` automatisch is verdwenen, of `CscService` actief is en of de netwerkshare weer online toegankelijk is.

```powershell safe
# Controleren of de reset is verwerkt en de service draait
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\CSC\Parameters" -ErrorAction SilentlyContinue
Get-Service -Name CscService | Select-Object Name, Status, StartType
```

---
id: win-file-icacls-rechten-backup-herstellen
title: NTFS-machtigingen van een mapstructuur back-uppen en terugzetten met icacls /save en /restore
category: windows
subcategory: Opslag en Bestanden
description: Maak een veilige back-up van NTFS-ACL's met icacls /save en herstel rechten foutloos met icacls /restore bij migraties of rechtenincidenten.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, NTFS, icacls, CMD]
tags: [icacls, ntfs, acl, backup, restore, machtigingen, rechten, sddl, bestandsbeheer]
wp: [B1-K1-W3, B1-K2-W2]
related: [ntfs-rechten-icacls, windows-ntfs-overerving-blokkeren-icacls-reset, win-file-shadow-copies-restore-previous-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je ingrijpende wijzigingen doorvoert op NTFS-machtigingen — zoals het verbreken van overerving, het opschonen van oude groepen of het migreren van een datamap — wil je een exacte momentopname van de huidige Access Control Lists (ACL's). Met `icacls /save` schrijf je alle machtigingen van een map en onderliggende bestanden weg in SDDL-formaat (Security Descriptor Definition Language). Gaat er iets mis, dan zet je met `icacls /restore` de oorspronkelijke rechten nauwkeurig terug.

## Belangrijkste onderdelen en parameters

Het correct combineren van het bronpad bij `/save` en het bovenliggende pad bij `/restore` is essentieel om te voorkomen dat rechten op de verkeerde map terechtkomen.

| Parameter | Richting | Functie |
| --- | --- | --- |
| `/save <bestand>` | Back-up | Slaat de DACL's in SDDL-formaat op in een tekstbestand |
| `/restore <bestand>` | Herstel | Past de opgeslagen ACL's opnieuw toe op de doelstructuur |
| `/t` | Back-up | Verwerkt recursief alle submappen en bestanden |
| `/c` | Beide | Gaat door met de overige objecten als bij één bestand een fout optreedt |
| `/q` | Beide | Onderdrukt succesmeldingen voor snellere en overzichtelijkere uitvoer |

Let goed op: `/save` slaat paden **relatief** op ten opzichte van de map die je opgeeft. Daarom moet je bij `/restore` de **bovenliggende map** opgeven als doelpad.

## Stappenplan en commando's

Maak eerst een back-upmap aan en exporteer de NTFS-machtigingen van bijvoorbeeld `D:\Projecten` inclusief alle submappen.

```cmd admin
mkdir C:\Backup\ACL
icacls "D:\Projecten" /save "C:\Backup\ACL\projecten_acl.txt" /t /c
```

Bekijk de eerste regels van het aangemaakte ACL-bestand om te controleren welk relatief pad is vastgelegd.

```powershell safe
# Eerste regels van het ACL-back-upbestand inspecteren
Get-Content -Path "C:\Backup\ACL\projecten_acl.txt" -TotalCount 6
```

Wanneer je de rechten wilt herstellen, geef je bij `/restore` de bovenliggende map (`D:\`) op in plaats van `D:\Projecten`. Gebruik bij `/restore` geen `/t`, omdat alle relatieve paden al in het bestand staan.

```cmd admin
icacls "D:\" /restore "C:\Backup\ACL\projecten_acl.txt" /c
```

## Voorbeeld

Hieronder zie je de uitvoer van `icacls /save` en een fragment van het gegenereerde SDDL-bestand.

```text output
processed file: D:\Projecten
processed file: D:\Projecten\Offerte2026
processed file: D:\Projecten\Offerte2026\begroting.xlsx
Successfully processed 148 files; Failed processing 0 files

Projecten
D:AI(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)(A;OICI;0x1301bf;;;S-1-5-21-3623811015-3361044348-30300820-1104)
```

Je ziet dat de eerste regel `Projecten` bevat zonder `D:\`. Daardoor zoekt `icacls "D:\" /restore` precies naar `D:\Projecten` en past de SDDL-regel op het juiste object toe.

## Veelvoorkomende fouten

- **Het volledige subpad opgeven bij `/restore`**: voer je `icacls "D:\Projecten" /restore ...` uit, dan zoekt `icacls` naar `D:\Projecten\Projecten` en faalt het herstel met *Het systeem kan het opgegeven pad niet vinden*. Geef altijd de bovenliggende map op.
- **Geen verhoogde opdrachtprompt gebruiken**: zonder administratorrechten (en zonder `SeRestorePrivilege`) kan `icacls` mappen waar je zelf geen toegang meer toe hebt niet uitlezen of herstellen.
- **Verwachten dat ook de eigenaar (Owner) wordt hersteld**: `icacls /save` bewaart standaard de DACL (machtigingen), maar niet altijd het eigendom van bestanden. Controleer na een herstel zo nodig het eigendom met `icacls /setowner`.
- **Het ACL-bestand handmatig bewerken in een editor met verkeerde codering**: `icacls` schrijft standaard in UTF-16 LE. Handmatig opslaan als UTF-8 of ANSI kan ervoor zorgen dat `/restore` de regels niet meer herkent.

## Controle achteraf

Vergelijk de actuele machtigingen op de hoofdmap en een representatieve submap om te bevestigen dat de groepen en overerving weer kloppen.

```cmd safe
icacls "D:\Projecten"
icacls "D:\Projecten\Offerte2026"
```

---
id: win-file-zone-identifier-unblock-file
title: Mark of the Web (Zone.Identifier Alternate Data Stream) inspecteren en veilig verwijderen met Unblock-File
category: windows
subcategory: Beveiliging en Endpoint
description: Inspecteer de Zone.Identifier Alternate Data Stream op gedownloade bestanden en hef de Mark of the Web veilig en selectief op met Unblock-File.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, NTFS, PowerShell, Beveiliging]
tags: [mark-of-the-web, motw, zone-identifier, unblock-file, alternate-data-stream, ads, downloads, smartscreen, beveiliging]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-downloads-mark-of-web-controleren, win-file-zip-7z-tar-compressie-windows11, win-file-icacls-rechten-backup-herstellen]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker een script, ZIP-archief, DLL of Office-document downloadt via een browser of e-mailclient, voegt Windows op NTFS-volumes automatisch een Alternate Data Stream (ADS) met de naam `Zone.Identifier` toe. Dit mechanisme heet Mark of the Web (MotW) en zorgt ervoor dat Windows SmartScreen, PowerShell Execution Policy (`RemoteSigned`) en Office Protected View extra beveiliging toepassen. Als een vertrouwd intern pakket of beheerscript daardoor wordt geblokkeerd, kun je de stream eerst inspecteren om de herkomst te verifiëren en daarna veilig verwijderen met `Unblock-File`.

## Belangrijkste onderdelen en parameters

De `Zone.Identifier`-stream bevat een `ZoneId`-nummer en vaak ook de oorspronkelijke `ReferrerUrl` en `HostUrl`.

| ZoneId | Betekenis in Windows | Typische herkomst |
| --- | --- | --- |
| `0` | Lokale computer | Lokaal aangemaakt bestand |
| `1` | Lokaal intranet | Interne server of intranetportaal |
| `2` | Vertrouwde websites | Site in de lijst Trusted Sites |
| `3` | Internet | Publieke websites en externe downloads |
| `4` | Websites met beperkte toegang | Onvertrouwde of geblokkeerde zones |

Verwijder Mark of the Web nooit blindelings voor een hele `Downloads`-map. Controleer altijd eerst of het bestand van een vertrouwde bron afkomstig is en scan het bij twijfel met Microsoft Defender.

## Stappenplan en commando's

Inspecteer eerst welke Alternate Data Streams aan een bestand hangen en lees de inhoud van `Zone.Identifier` uit.

```powershell safe
# Alle streams van een gedownload bestand tonen
Get-Item -Path "C:\Users\j.bakker\Downloads\BeheerTool.ps1" -Stream *

# Inhoud van Zone.Identifier uitlezen (inclusief ZoneId en HostUrl)
Get-Content -Path "C:\Users\j.bakker\Downloads\BeheerTool.ps1" -Stream Zone.Identifier
```

Heb je vastgesteld dat het bestand legitiem en veilig is, verwijder de blokkade dan voor dat specifieke bestand met `Unblock-File`.

```powershell safe
# Mark of the Web verwijderen van één vertrouwd bestand
Unblock-File -Path "C:\Users\j.bakker\Downloads\BeheerTool.ps1"
```

Heb je een vertrouwd ZIP-archief uitgepakt zonder het archief vooraf te deblokkeren, dan hebben alle uitgepakte bestanden de `Zone.Identifier`-stream geërfd. Deblokkeer in dat geval alleen die specifieke doelmap.

```powershell safe
# Alleen bestanden in een specifieke vertrouwde map deblokkeren
Get-ChildItem -Path "C:\Tools\InterneModule" -File -Recurse | Unblock-File
```

## Voorbeeld

Hieronder zie je de uitvoer van `Get-Item -Stream *` en `Get-Content -Stream Zone.Identifier` voor een gedownload bestand.

```text output
PSPath        : Microsoft.PowerShell.Core\FileSystem::C:\Users\j.bakker\Downloads\BeheerTool.ps1::$DATA
Stream        : :$DATA
Length        : 4812

PSPath        : Microsoft.PowerShell.Core\FileSystem::C:\Users\j.bakker\Downloads\BeheerTool.ps1:Zone.Identifier
Stream        : Zone.Identifier
Length        : 142

[ZoneTransfer]
ZoneId=3
ReferrerUrl=https://intranet.voorbeeld.nl/downloads
HostUrl=https://downloads.voorbeeld.nl/scripts/BeheerTool.ps1
```

De waarde `ZoneId=3` laat zien dat Windows het bestand als afkomstig van het internet beschouwt. Nadat je de `HostUrl` hebt geverifieerd, kun je het bestand veilig deblokkeren.

## Veelvoorkomende fouten

- **Een ZIP-bestand eerst uitpakken en daarna pas het ZIP-bestand deblokkeren**: bestanden die al zijn uitgepakt behouden hun eigen `Zone.Identifier`. Deblokkeer bij voorkeur het `.zip`-archief vóór het uitpakken, of gebruik `Unblock-File` op de uitgepakte map.
- **Streams verwachten op FAT32- of exFAT-schijven**: Alternate Data Streams zijn een NTFS-functie. Kopieer je een bestand naar een FAT32-USB-stick, dan verdwijnt de `Zone.Identifier`-stream automatisch.
- **Massaal `Unblock-File` uitvoeren op `C:\Users\...\Downloads`**: hiermee schakel je de beveiliging uit voor alle willekeurige downloads, inclusief mogelijke phishingdocumenten. Werk altijd gericht per bestand of gecontroleerde map.
- **Denken dat `Unblock-File` ook Windows Defender-detecties opheft**: `Unblock-File` verwijdert alleen de `Zone.Identifier`-stream, niet een antivirusblokkade of AppLocker/WDAC-beleid.

## Controle achteraf

Controleer of de `Zone.Identifier`-stream daadwerkelijk is verwijderd en alleen de standaard `:$DATA`-stream overblijft.

```powershell safe
# Verifiëren dat Zone.Identifier is verdwenen
Get-Item -Path "C:\Users\j.bakker\Downloads\BeheerTool.ps1" -Stream *
```

---
id: win-file-zip-7z-tar-compressie-windows11
title: Native ondersteuning voor .zip, .7z, .rar en .tar in Windows 11 Verkenner en CLI
category: windows
subcategory: Windows 11 Beheer
description: Pak .zip-, .7z-, .rar- en .tar-archieven uit en maak gecomprimeerde bestanden aan in Windows 11 zonder externe software via Verkenner en tar.exe.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Windows 11, tar, PowerShell]
tags: [zip, 7z, rar, tar, compressie, libarchive, windows-11, verkenner, compress-archive, uitpakken]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-file-zone-identifier-unblock-file, win-file-folder-options-quick-access-reset, win-file-subst-virtuele-stationsletter]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel organisaties mogen eindgebruikers geen extra uitpakprogramma's installeren vanwege beveiligingsbeleid of patchbeheer. Windows 11 biedt dankzij de ingebouwde `libarchive`-integratie standaard ondersteuning voor moderne archiefformaten zoals `.zip`, `.7z`, `.rar` en `.tar` (inclusief `.tar.gz`, `.tar.bz2` en `.tar.zst`). Zowel via Windows Verkenner als via het ingebouwde `tar.exe`-commando kun je archieven inspecteren, uitpakken en aanmaken zonder software van derden.

## Belangrijkste onderdelen en parameters

Onderstaande tabel vat samen welke mogelijkheden Windows 11 standaard biedt in Verkenner, `tar.exe` en PowerShell.

| Formaat | Uitpakken in Verkenner (Win 11 23H2+) | Aanmaken in Verkenner (Win 11 24H2+) | CLI-commando |
| --- | --- | --- | --- |
| `.zip` | Ja | Ja | `tar -a -cf` of `Compress-Archive` |
| `.7z` | Ja | Ja | `tar -a -cf` / `tar -xf` |
| `.rar` | Ja | Nee (alleen uitpakken) | `tar -xf` (alleen uitpakken) |
| `.tar` / `.tar.gz` | Ja | Ja | `tar -czf` / `tar -xzf` |

Op Windows 10 is `tar.exe` ook aanwezig in `C:\Windows\System32\tar.exe`, maar ondersteunt Windows Verkenner alleen `.zip`. Voor met wachtwoord versleutelde `.7z`- of `.rar`-bestanden blijft in alle Windows-versies nog wel een externe tool (zoals 7-Zip) vereist.

## Stappenplan en commando's

Inspecteer eerst de inhoud van een archief voordat je het uitpakt, zodat je ziet welke mappenstructuur wordt aangemaakt.

```cmd safe
tar -tf C:\Downloads\logpakket.7z
```

Pak een `.rar`-, `.7z`- of `.tar.gz`-archief uit naar een specifieke doelmap met `-C`. Zorg dat de doelmap bestaat.

```cmd safe
mkdir C:\Temp\Uitgepakt
tar -xf C:\Downloads\logpakket.7z -C C:\Temp\Uitgepakt
```

Maak vanuit de opdrachtprompt of PowerShell een `.zip`- of `.tar.gz`-archief aan. De vlag `-a` laat `tar.exe` het compressieformaat automatisch bepalen op basis van de bestandsextensie.

```cmd safe
tar -a -cf C:\Backup\rapporten.zip -C C:\Data Rapporten
tar -czf C:\Backup\logs.tar.gz -C C:\Logs .
```

Voor eenvoudige PowerShell-scripts op `.zip`-bestanden kun je ook de ingebouwde cmdlets `Compress-Archive` en `Expand-Archive` gebruiken.

```powershell safe
# Map comprimeren naar .zip met PowerShell
Compress-Archive -Path "C:\Data\Rapporten" -DestinationPath "C:\Backup\rapporten.zip" -CompressionLevel Optimal -Force
```

## Voorbeeld

Hieronder zie je de uitvoer bij het opvragen van de versie van `tar.exe` en het tonen van de inhoud van een `.7z`-archief.

```text output
bsdtar 3.7.4 - libarchive 3.7.4 zlib/1.2.13 liblzma/5.4.3 bz2lib/1.0.8 libzstd/1.5.5
Logs/
Logs/app-2026-12-01.log
Logs/app-2026-12-02.log
Logs/samenvatting.csv
```

De vermelding van `bsdtar` en `libarchive` bevestigt dat het ingebouwde Windows-hulpprogramma meerdere compressieformaten ondersteunt.

## Veelvoorkomende fouten

- **Wachtwoordbeveiligde `.7z`- of `.rar`-archieven proberen te openen**: de native Windows 11-ondersteuning biedt geen ondersteuning voor versleutelde archieven en geeft een algemene foutmelding. Gebruik hiervoor een goedgekeurde tool zoals 7-Zip.
- **Doelmap niet aangemaakt bij `tar -C`**: als de map achter `-C` niet bestaat, stopt `tar.exe` direct met de melding *could not chdir to*. Maak de map altijd vooraf aan.
- **Grote bestanden (> 2 GB) comprimeren met `Compress-Archive` in Windows PowerShell 5.1**: door een beperking in de gebruikte .NET-API kan `Compress-Archive` falen bij bestanden boven 2 GB. Gebruik in dat geval `tar -a -cf`.
- **Verwachten dat aanmaken van `.7z`/`.tar` in Verkenner werkt op Windows 11 22H2/23H2**: het contextmenu *Comprimeren naar > 7z / TAR* is pas geïntroduceerd vanaf Windows 11 24H2.

## Controle achteraf

Controleer of de juiste `tar.exe` uit System32 wordt gebruikt en verifieer de inhoud van het aangemaakte of uitgepakte archief.

```powershell safe
# Controleren welke tar.exe actief is en archiefinhoud verifiëren
(Get-Command tar.exe).Source
tar -tf "C:\Backup\rapporten.zip" | Select-Object -First 10
```

---
id: win-file-efs-certificaat-backup-verlies
title: Waarom je een EFS-certificaat altijd moet back-uppen (.pfx) om dataverlies te voorkomen
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp hoe het Encrypting File System (EFS) werkt en maak tijdig een .pfx-back-up van het EFS-certificaat met privésleutel om permanent dataverlies te voorkomen.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, EFS, NTFS, Certificaten, PowerShell]
tags: [efs, encryptie, certificaat, pfx, backup, cipher, dataverlies, ntfs, bitlocker, herstel]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-efs-bestandsencryptie-vs-bitlocker, win-file-icacls-rechten-backup-herstellen, win-file-shadow-copies-restore-previous-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het Encrypting File System (EFS) op NTFS-volumes maakt het mogelijk om individuele bestanden of mappen transparant te versleutelen voor één specifieke gebruiker. In de praktijk leidt EFS echter vaak tot onherstelbaar dataverlies: wanneer een gebruikersprofiel corrupt raakt, een laptop wordt herïnstalleerd of een lokaal account wordt verwijderd, verdwijnt ook het EFS-certificaat met bijbehorende privésleutel. Zonder een vooraf geëxporteerde `.pfx`-back-up (of een geconfigureerde Data Recovery Agent) zijn de versleutelde bestanden — zelfs als je de bestanden zelf wel hebt geback-upt — permanent onleesbaar.

## Hoe EFS-sleutels en certificaten werken

Wanneer een gebruiker voor het eerst het vinkje *Inhoud versleutelen om gegevens te beveiligen* inschakelt, genereert Windows automatisch een zelfondertekend EFS-certificaat in het persoonlijke certificaatarchief (`Cert:\CurrentUser\My`).

| Onderdeel | Locatie of kenmerk | Rol bij toegang en herstel |
| --- | --- | --- |
| File Encryption Key (FEK) | Opgeslagen in NTFS-metadata van het bestand | Symmetrische sleutel die de bestandsinhoud versleutelt |
| EFS-certificaat + privésleutel | `Cert:\CurrentUser\My` (EKU `1.3.6.1.4.1.311.10.3.4`) | Ontsleutelt de FEK voor de gebruiker |
| `.pfx`-back-upbestand | Extern opgeslagen (met wachtwoord) | Bevat certificaat én privésleutel voor herstel op een nieuw profiel |
| Data Recovery Agent (DRA) | Domeinbeleid (GPO) | Centrale noodsleutel waarmee beheerders EFS-bestanden kunnen herstellen |

Een veelgemaakte denkfout is dat een administrator altijd bij EFS-bestanden kan door eigenaar te worden van het bestand. Eigendom overnemen helpt niet, omdat alleen de privésleutel van het EFS-certificaat de FEK kan ontsleutelen.

## Stappenplan en commando's

Controleer eerst welke bestanden met EFS zijn versleuteld en welke certificaatvingerafdruk (thumbprint) eraan gekoppeld is.

```cmd safe
cipher /c "C:\Users\j.bakker\Documents\Vertrouwelijk.docx"
```

Zoek in PowerShell het actieve EFS-certificaat van de huidige gebruiker op via de Enhanced Key Usage OID `1.3.6.1.4.1.311.10.3.4` (Encrypting File System).

```powershell safe
# EFS-certificaten van de huidige gebruiker opvragen
Get-ChildItem -Path Cert:\CurrentUser\My |
    Where-Object { $_.EnhancedKeyUsageList.ObjectId -contains "1.3.6.1.4.1.311.10.3.4" } |
    Select-Object Subject, Thumbprint, NotAfter, HasPrivateKey
```

Exporteer het EFS-certificaat inclusief privésleutel naar een met wachtwoord beveiligd `.pfx`-bestand. Bewaar dit bestand op een veilige, externe locatie (zoals een wachtwoordkluis of beveiligde beheerkluis), nooit alleen op dezelfde schijf.

```powershell safe
# EFS-certificaat veilig exporteren naar .pfx (wachtwoord interactief opvragen)
$efsCert = Get-ChildItem -Path Cert:\CurrentUser\My |
    Where-Object { $_.EnhancedKeyUsageList.ObjectId -contains "1.3.6.1.4.1.311.10.3.4" } |
    Select-Object -First 1

$wachtwoord = Read-Host -Prompt "Voer een sterk wachtwoord in voor het PFX-bestand" -AsSecureString
Export-PfxCertificate -Cert $efsCert -FilePath "E:\SleutelBackup\efs-jbakker.pfx" -Password $wachtwoord
```

Je kunt het EFS-certificaat ook interactief exporteren met `cipher /x C:\Temp\efs-backup` (dit vraagt om bevestiging en maakt een `.pfx`-bestand aan).

## Voorbeeld

Hieronder zie je de uitvoer van `cipher /c` op een met EFS versleuteld bestand.

```text output
 Listing C:\Users\j.bakker\Documents\
 New files added to this directory will not be encrypted.

E Vertrouwelijk.docx
  Compatibility level:
    Windows XP/Server 2003

  Users who can decrypt this file:
    CORP\j.bakker [j.bakker@corp.local]
    Certificate thumbprint: 4A91 7C2E 8810 F3B4 912D 6E44 109B 772A 5C11 08EF

  No recovery certificate found.
```

De melding `No recovery certificate found` is een belangrijk waarschuwingssignaal: er is geen Data Recovery Agent actief. Als de gebruiker het certificaat met deze thumbprint verliest, kan niemand het bestand ooit nog openen.

## Veelvoorkomende fouten

- **Alleen een `.cer`-bestand exporteren**: een `.cer`-bestand bevat uitsluitend de publieke sleutel. Voor het ontsleutelen van bestanden is de privésleutel noodzakelijk, dus exporteer altijd als `.pfx`.
- **De `.pfx`-back-up opslaan in dezelfde versleutelde map**: als het profiel of de schijf verloren gaat, ben je ook de back-up kwijt. Bewaar het `.pfx`-bestand op een aparte, fysiek of centraal beveiligde locatie.
- **Een gebruikerswachtwoord forceren via lokale reset zonder herstelsleutel**: op niet-domeinclients kan een geforceerde wachtwoordreset door een andere beheerder de toegang tot de DPAPI-hoofdsleutel en daarmee de EFS-privésleutel verbreken.
- **EFS verwarren met BitLocker**: BitLocker versleutelt het volledige volume en werkt met herstelsleutels in Entra ID of AD. Voor standaard werkplekbeveiliging heeft BitLocker vrijwel altijd de voorkeur boven EFS.

## Controle achteraf

Controleer of het `.pfx`-bestand is aangemaakt en of je de inhoud en het certificaat kunt verifiëren zonder het direct te importeren.

```powershell safe
# Controleren of het PFX-bestand aanwezig is en grootte controleren
Get-Item -Path "E:\SleutelBackup\efs-jbakker.pfx" | Select-Object Name, Length, LastWriteTime
```

---
id: win-file-folder-options-quick-access-reset
title: Vastgelopen Snelle toegang (Quick Access / Home) in Windows 11 Verkenner resetten
category: windows
subcategory: Windows 11 Beheer
description: Los een traag of vastgelopen Start- en Snelle toegang-scherm in Windows 11 Verkenner op door de AutomaticDestinations-cache veilig te resetten.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Windows 11, Verkenner, PowerShell]
tags: [quick-access, snelle-toegang, automaticdestinations, customdestinations, verkenner, explorer, windows-11, troubleshooting]
wp: [B1-K2-W2, P2-K1-W2]
related: [win-file-smb-mapping-persistent-net-use, win-file-zip-7z-tar-compressie-windows11, win-file-subst-virtuele-stationsletter]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Windows Verkenner vastloopt op het tabblad *Start* (Home / Snelle toegang), minutenlang blijft laden of weigert mappen vast te pinnen, is de oorzaak vaak een beschadigd Jump List-bestand in `AutomaticDestinations` of een vastgepinde netwerkshare die niet meer bestaat. Door de `AutomaticDestinations`-cache van het gebruikersprofiel te resetten, herstel je Verkenner binnen enkele seconden zonder dat persoonlijke documenten of mappen verloren gaan.

## Belangrijkste onderdelen en parameters

Windows bewaart vastgezette mappen, recente bestanden en Jump Lists per gebruiker in verborgen mappen onder `%APPDATA%`.

| Bestand of map | Pad | Inhoud |
| --- | --- | --- |
| Snelle toegang-bestand | `%APPDATA%\Microsoft\Windows\Recent\AutomaticDestinations\f01b4d95cf55d32a.automaticDestinations-ms` | Vastgepinde mappen in Verkenner (Quick Access / Start) |
| Alle automatische Jump Lists | `%APPDATA%\Microsoft\Windows\Recent\AutomaticDestinations\*` | Recente items van Verkenner en taakbalk-apps |
| Aangepaste Jump Lists | `%APPDATA%\Microsoft\Windows\Recent\CustomDestinations\*` | Vastgepinde items binnen applicatie-Jump Lists |
| Proces | `explorer.exe` | Windows-shell en Verkenner; moet kort herstart worden bij reset |

Als je alleen het bestand `f01b4d95cf55d32a.automaticDestinations-ms` verwijdert, reset je uitsluitend de vastgepinde mappen van Verkenner en blijven de Jump Lists van bijvoorbeeld Word en Excel intact.

## Stappenplan en commando's

Controleer eerst welke bestanden aanwezig zijn in `AutomaticDestinations` en of het specifieke Snelle toegang-bestand bestaat.

```powershell safe
# Huidige AutomaticDestinations-bestanden inventariseren
$autoPad = Join-Path $env:APPDATA "Microsoft\Windows\Recent\AutomaticDestinations"
Get-ChildItem -Path $autoPad | Select-Object Name, Length, LastWriteTime
```

Stop `explorer.exe` tijdelijk zodat het bestand niet vergrendeld is, verwijder alleen het Snelle toegang-bestand en start Verkenner weer op.

```powershell safe
# Alleen Snelle toegang (Quick Access) resetten
$qaBestand = Join-Path $env:APPDATA "Microsoft\Windows\Recent\AutomaticDestinations\f01b4d95cf55d32a.automaticDestinations-ms"

Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Remove-Item -Path $qaBestand -Force -ErrorAction SilentlyContinue
Start-Process explorer.exe
```

Blijft Verkenner alsnog hangen op recente bestanden of kapotte Jump Lists, wis dan de volledige inhoud van `AutomaticDestinations` en `CustomDestinations`.

```powershell safe
# Volledige Jump List- en Snelle toegang-cache opschonen
$autoPad   = Join-Path $env:APPDATA "Microsoft\Windows\Recent\AutomaticDestinations\*"
$customPad = Join-Path $env:APPDATA "Microsoft\Windows\Recent\CustomDestinations\*"

Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Remove-Item -Path $autoPad, $customPad -Force -ErrorAction SilentlyContinue
Start-Process explorer.exe
```

## Voorbeeld

Hieronder zie je de uitvoer van de inventarisatie vóór de reset, met daarin het bestand voor Snelle toegang.

```text output
Name                                          Length LastWriteTime
----                                          ------ -------------
5f7b5f1e01b83767.automaticDestinations-ms      12288 14-12-2026 16:40:12
f01b4d95cf55d32a.automaticDestinations-ms     184320 15-12-2026 08:52:03
f0275e8685d95486.automaticDestinations-ms       8192 12-12-2026 11:18:45
```

Een opvallend groot `f01b4d95cf55d32a.automaticDestinations-ms`-bestand (zoals 180 KB of meer) wijst vaak op een vervuilde of beschadigde Snelle toegang-lijst.

## Veelvoorkomende fouten

- **Commando uitvoeren als een ander beheeraccount**: `$env:APPDATA` verwijst dan naar het profiel van de administrator in plaats van de getroffen eindgebruiker. Voer het script uit in de sessie van de gebruiker zelf of vervang `$env:APPDATA` door het exacte profielpad.
- **Vergeten `explorer.exe` te herstarten**: als je het PowerShell-venster sluit nadat `explorer.exe` is gestopt zonder `Start-Process explorer.exe` uit te voeren, blijft de taakbalk weg tot je via Taakbeheer (`Ctrl+Shift+Esc`) handmatig `explorer.exe` start.
- **Map zelf verwijderen in plaats van de inhoud**: verwijder nooit de map `AutomaticDestinations` zelf, alleen de bestanden erin. Anders kan Windows moeite hebben nieuwe Jump Lists op te slaan.
- **Oorzaak niet wegnemen bij dode netwerkshares**: als een verouderde netwerkshare via een logon-script direct weer wordt vastgepind, komt de vertraging terug. Schoon ook onbereikbare netwerkkoppelingen op.

## Controle achteraf

Open Windows Verkenner (`Win+E`), controleer of *Start* direct laadt en test of je weer een map kunt vastpinnen aan Snelle toegang. Controleer daarna of Windows het bestand schoon opnieuw heeft aangemaakt.

```powershell safe
# Controleren of explorer draait en het nieuwe Snelle toegang-bestand is aangemaakt
Get-Process -Name explorer | Select-Object Name, Id, StartTime
Get-Item -Path (Join-Path $env:APPDATA "Microsoft\Windows\Recent\AutomaticDestinations\f01b4d95cf55d32a.automaticDestinations-ms") -ErrorAction SilentlyContinue
```

---
id: win-file-storage-spaces-mirror-client
title: Eenvoudige tweevoudige mirror op een Windows 11-werkstation inrichten met Storage Spaces
category: windows
subcategory: Opslag en Bestanden
description: Richt een tweevoudige Storage Spaces-mirror in op een Windows 11-werkstation met PowerShell voor bescherming tegen schijfuitval zonder hardware-RAID.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Storage Spaces, PowerShell, Opslag]
tags: [storage-spaces, mirror, opslagpool, virtual-disk, redundantie, werkstation, powershell, schijven, ntfs]
wp: [B1-K1-W1, B1-K1-W3]
related: [windows-storage-spaces-pool-uitbreiden, win-file-shadow-copies-restore-previous-client, win-file-icacls-rechten-backup-herstellen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op krachtige Windows 11-werkstations voor CAD, videobewerking of lokale virtualisatie wil je vaak bescherming tegen het uitvallen van een dataschijf, zonder afhankelijk te zijn van een aparte hardware-RAID-controller. Met Storage Spaces bundel je twee (of meer) fysieke schijven tot een opslagpool en maak je een tweevoudige mirror (*Two-way mirror*) aan. Alle gegevens worden automatisch naar beide schijven geschreven, zodat het werkstation doorwerkt als één schijf defect raakt.

## Belangrijkste onderdelen en parameters

Storage Spaces werkt in drie lagen: fysieke schijven (`PhysicalDisk`), de opslagpool (`StoragePool`) en de virtuele schijf (`VirtualDisk`) waarop een partitie en bestandssysteem komen.

| Laag | PowerShell-cmdlet | Belangrijke parameters |
| --- | --- | --- |
| Fysieke schijven | `Get-PhysicalDisk` | `-CanPool $true` selecteert schone, beschikbare schijven |
| Opslagpool | `New-StoragePool` | `-FriendlyName`, `-StorageSubsystemFriendlyName`, `-PhysicalDisks` |
| Virtuele schijf | `New-VirtualDisk` | `-ResiliencySettingName Mirror`, `-NumberOfDataCopies 2`, `-ProvisioningType Thin` |
| Volume | `Initialize-Disk`, `New-Partition`, `Format-Volume` | GPT-partitiestijl, stationsletter en NTFS-formatering |

**Belangrijk**: een mirror biedt redundantie tegen schijfuitval, maar is **geen back-up**. Onbedoeld verwijderde bestanden of ransomware worden direct naar beide schijven gespiegeld.

## Stappenplan en commando's

Controleer eerst welke fysieke schijven beschikbaar zijn voor een opslagpool (`CanPool` moet `True` zijn). Let goed op dat je niet per ongeluk een schijf met bestaande data kiest.

```powershell safe
# Beschikbare fysieke schijven voor Storage Spaces tonen
Get-PhysicalDisk | Select-Object FriendlyName, MediaType, CanPool, Size, OperationalStatus
```

Maak de opslagpool aan met de geschikte schijven en richt daarop direct een tweevoudige mirror in. In dit voorbeeld gebruiken we `Thin`-provisioning zodat de pool flexibel uitbreidbaar blijft.

```powershell change admin
# Opslagpool aanmaken met alle beschikbare schijven (minimaal 2)
$schijven = Get-PhysicalDisk -CanPool $true
$pool = New-StoragePool -FriendlyName "WerkstationPool" `
    -StorageSubsystemFriendlyName "Windows Storage*" `
    -PhysicalDisks $schijven

# Tweevoudige mirror virtuele schijf aanmaken van 500 GB
$vdisk = New-VirtualDisk -StoragePoolFriendlyName "WerkstationPool" `
    -FriendlyName "ProjectMirror" `
    -ResiliencySettingName Mirror `
    -NumberOfDataCopies 2 `
    -ProvisioningType Thin `
    -Size 500GB
```

Initialiseer de nieuwe virtuele schijf met GPT, maak een partitie aan met stationsletter `M:` en formatteer het volume als NTFS.

```powershell change admin
# Virtuele schijf initialiseren, partitioneren en formatteren
$vdisk | Get-Disk |
    Initialize-Disk -PartitionStyle GPT -PassThru |
    New-Partition -DriveLetter M -UseMaximumSize |
    Format-Volume -FileSystem NTFS -NewFileSystemLabel "ProjectData" -Confirm:$false
```

## Voorbeeld

Hieronder zie je de uitvoer na het inrichten van de opslagpool en de tweevoudige mirror.

```text output
FriendlyName  ResiliencySettingName OperationalStatus HealthStatus IsManualAttach   Size
------------  --------------------- ----------------- ------------ --------------   ----
ProjectMirror Mirror                OK                Healthy      False          500 GB

DriveLetter FriendlyName FileSystemType DriveType HealthStatus OperationalStatus SizeRemaining   Size
----------- ------------ -------------- --------- ------------ ----------------- -------------   ----
M           ProjectData  NTFS           Fixed     Healthy      OK                    499.78 GB 500 GB
```

Zowel de virtuele schijf als het NTFS-volume hebben de status `Healthy` en `OK`.

## Veelvoorkomende fouten

- **`CanPool` staat op `False`**: als een schijf nog oude partities bevat, weigert Storage Spaces deze op te nemen. Controleer of de schijf leeg mag en wis oude partities eerst met `Clear-Disk -RemoveData`.
- **Schijven van sterk verschillende snelheid mengen**: het combineren van een snelle NVMe-SSD en een trage HDD in één mirror zorgt dat schrijfacties worden afgeremd door de traagste schijf. Gebruik bij voorkeur identieke schijven.
- **Overprovisioning met `Thin` zonder monitoring**: bij `Thin`-provisioning kun je een grotere virtuele schijf opgeven dan de fysieke capaciteit. Raakt de fysieke pool vol, dan gaat het volume offline. Houd de vrije poolruimte goed in de gaten.
- **USB-schijven gebruiken voor een permanente mirror**: losse USB-behuizingen vallen vaker kort weg, waardoor de mirror continu moet herbouwen (`Repair-VirtualDisk`). Gebruik voor werkstations interne SATA- of NVMe-schijven.

## Controle achteraf

Controleer de gezondheid van de opslagpool, de virtuele schijf en de onderliggende fysieke schijven.

```powershell safe
# Gezondheidsstatus van pool, virtuele schijf en fysieke schijven controleren
Get-StoragePool -FriendlyName "WerkstationPool" | Select-Object FriendlyName, HealthStatus, OperationalStatus, Size, AllocatedSize
Get-VirtualDisk -FriendlyName "ProjectMirror" | Select-Object FriendlyName, ResiliencySettingName, HealthStatus, OperationalStatus
Get-StoragePool -FriendlyName "WerkstationPool" | Get-PhysicalDisk | Select-Object FriendlyName, HealthStatus, OperationalStatus
```

---
id: win-file-shadow-copies-restore-previous-client
title: Vorige versies van bestanden op een lokale schijf of netwerkshare terughalen zonder hersteltool
category: windows
subcategory: Diagnostiek en Herstel
description: Herstel per ongeluk overschreven of verwijderde bestanden op een Windows-client of netwerkshare via Vorige versies en Volume Shadow Copies.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, VSS, NTFS, SMB, PowerShell]
tags: [vorige-versies, previous-versions, vss, shadow-copy, schaduwkopie, bestandsherstel, vssadmin, herstel, smb]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-vss-vorige-versies-schaduwkopieen-client, win-file-icacls-rechten-backup-herstellen, win-file-smb-mapping-persistent-net-use]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker een belangrijk document per ongeluk heeft overschreven of verwijderd, hoef je niet altijd direct een volledige back-up terug te vragen bij de beheerafdeling. Via het tabblad *Vorige versies* (Previous Versions) in Windows Verkenner — of via Volume Shadow Copy Service (VSS) op de opdrachtregel — kun je oudere momentopnamen van bestanden en mappen direct herstellen. Dit werkt zowel op lokale NTFS-volumes (mits Systeembeveiliging actief is) als op zakelijke SMB-netwerkshares waar de bestandsserver schaduwkopieën bijhoudt.

## Belangrijkste onderdelen en parameters

Onderstaande tabel laat zien waar Vorige versies vandaan komen en welke tools je gebruikt om ze te inspecteren.

| Bron | Voorwaarde | Inspectie en herstel |
| --- | --- | --- |
| Lokale schijf (`C:\`, `D:\`) | Systeembeveiliging (herstelpunten) ingeschakeld | Verkenner (*Eigenschappen > Vorige versies*) of `vssadmin` |
| SMB-netwerkshare (`\\filesrv01\...`) | Schaduwkopieën actief op de Windows-bestandsserver | Verkenner (*Vorige versies*) of `@GMT-...`-pad |
| `vssadmin list shadows` | Verhoogde opdrachtprompt | Toont alle lokale schaduwkopieën en hun `DeviceObject`-pad |
| `mklink /d` | Verhoogde opdrachtprompt | Koppelt een lokale schaduwkopie tijdelijk alleen-lezen als map |

Kopieer een hersteld bestand bij voorkeur eerst naar een andere locatie of onder een nieuwe naam, zodat je de huidige versie niet onbedoeld overschrijft voordat je de inhoud hebt gecontroleerd.

## Stappenplan en commando's

In Windows Verkenner klik je met rechts op de map of het bestand (lokaal of op een netwerkshare), kies je *Eigenschappen* (in Windows 11 eerst *Meer opties weergeven*) en open je het tabblad *Vorige versies*. Selecteer een momentopname en kies *Openen* om het bestand veilig te kopiëren, of *Herstellen* om de huidige versie te vervangen.

Wil je op een lokale client via de opdrachtregel controleren of er schaduwkopieën aanwezig zijn, gebruik dan `vssadmin` of `Get-CimInstance`.

```cmd admin
vssadmin list shadows
```

```powershell safe
# Lokale schaduwkopieën overzichtelijk opvragen via CIM
Get-CimInstance -ClassName Win32_ShadowCopy |
    Select-Object ID, InstallDate, DeviceObject
```

Wanneer het tabblad *Vorige versies* leeg blijft maar er wel een lokale schaduwkopie bestaat, kun je het `DeviceObject`-pad tijdelijk koppelen met een symbolische link om bestanden veilig terug te kopiëren. Let op de afsluitende backslash achter het schaduwkopiepad.

```cmd admin
mklink /d C:\ShadowTemp \\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy1\
robocopy "C:\ShadowTemp\Users\j.bakker\Documents" "C:\Herstel" "Jaarplan.docx"
rmdir C:\ShadowTemp
```

## Voorbeeld

Hieronder zie je de uitvoer van `vssadmin list shadows` op een Windows 11-werkstation met één beschikbare lokale schaduwkopie.

```text output
vssadmin 1.1 - Volume Shadow Copy Service administrative command-line tool
(C) Copyright 2001-2013 Microsoft Corp.

Contents of shadow copy set ID: {8b4f12a0-3c1e-4d55-9a21-6e8b9c01d4f2}
   Contained 1 shadow copies at creation time: 14-12-2026 09:00:14
      Shadow Copy ID: {3d9c71e2-5a44-4b10-8c3e-1f2a9d04b678}
         Original Volume: (C:)\\?\Volume{a1b2c3d4-0000-0000-0000-100000000000}\
         Shadow Copy Volume: \\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy1
         Originating Machine: WKST-042.corp.local
         Service Machine: WKST-042.corp.local
         Provider: 'Microsoft Software Shadow Copy provider 1.0'
         Type: ClientAccessibleWriters
         Attributes: Persistent, Client-accessible, No auto release, Differential, Auto recovered
```

Het pad `\\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy1` gebruik je (met afsluitende `\`) als bron bij `mklink /d`.

## Veelvoorkomende fouten

- **`rmdir /s` gebruiken op de symbolische link**: gebruik bij het opruimen van `C:\ShadowTemp` altijd alleen `rmdir C:\ShadowTemp` (zonder `/s`). Met `/s` riskeer je dat opdrachten de gekoppelde inhoud proberen te doorlopen.
- **Afsluitende backslash vergeten bij `mklink /d`**: zonder de `\` aan het einde van `\\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy1\` werkt de koppeling niet en geeft Verkenner of CMD een padfout.
- **Verwachten dat lokale Vorige versies standaard aanstaan**: op veel Windows 11-installaties staat Systeembeveiliging standaard uit. Zonder actief herstelpunt zijn er geen lokale schaduwkopieën beschikbaar.
- **Bestand direct overschrijven met *Herstellen***: als blijkt dat de vorige versie te oud was, ben je de nieuwste wijzigingen kwijt. Kies daarom eerst *Openen* of *Kopiëren naar...* om beide versies te vergelijken.

## Controle achteraf

Verifieer dat het herstelde bestand leesbaar is, de juiste wijzigingsdatum heeft en dat de tijdelijke symbolische link netjes is opgeruimd.

```powershell safe
# Hersteld bestand controleren en verifiëren dat de tijdelijke koppeling weg is
Get-Item -Path "C:\Herstel\Jaarplan.docx" | Select-Object Name, Length, LastWriteTime
Test-Path "C:\ShadowTemp"
```

---
id: win-file-subst-virtuele-stationsletter
title: Een diepe lokale map tijdelijk koppelen als stationsletter met subst voor legacy-applicaties
category: windows
subcategory: Opdrachtprompt
description: Koppel een diep lokaal mappad tijdelijk aan een virtuele stationsletter met subst om padlengtelimieten en oude applicaties op Windows te ondersteunen.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, Bestandssysteem]
tags: [subst, stationsletter, legacy, max-path, virtuele-schijf, opdrachtprompt, cmd, bestandsbeheer, padlengte]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-file-smb-mapping-persistent-net-use, win-file-folder-options-quick-access-reset, win-file-zip-7z-tar-compressie-windows11]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sommige oudere Windows-applicaties (legacy-software, bouwscripts of boekhoudpakketten) werken niet goed met lange mappaden boven de 260 tekens (`MAX_PATH`), spaties in mapnamen of vereisen een vaste stationsletter zoals `X:`. Met het ingebouwde commando `subst` koppel je een willekeurige lokale map tijdelijk als virtuele stationsletter. De bestanden blijven gewoon op hun oorspronkelijke plek staan, maar worden direct bereikbaar via een kort pad.

## Belangrijkste onderdelen en parameters

`subst` is lichtgewicht, vereist geen administratorrechten en werkt direct binnen de huidige gebruikerssessie.

| Commando | Functie | Opmerking |
| --- | --- | --- |
| `subst` | Toont alle actieve virtuele stationsletters | Geeft niets terug als er geen koppelingen zijn |
| `subst X: "C:\Pad\Naar\Map"` | Koppelt het opgegeven pad als `X:` | Gebruik aanhalingstekens bij spaties in het pad |
| `subst X: /d` | Verwijdert de virtuele stationsletter `X:` | Verwijdert alleen de koppeling, niet de onderliggende bestanden |

Let op de reikwijdte: een `subst`-koppeling geldt **alleen voor de huidige aanmeldsessie** en verdwijnt na opnieuw opstarten of afmelden. Bovendien zijn koppelingen door UAC-sessiescheiding niet zichtbaar tussen een standaard- en een verhoogde (administrator) terminal.

## Stappenplan en commando's

Controleer eerst welke stationsletters al bezet zijn en of er al `subst`-koppelingen actief zijn.

```cmd safe
subst
```

Koppel daarna de diepe lokale map aan een vrije stationsletter, bijvoorbeeld `X:`.

```cmd safe
subst X: "C:\Projecten\KlantA\2026\Financieel\LegacyExport\Data"
```

Controleer direct de inhoud van de nieuwe virtuele schijf om te zien of de legacy-applicatie het korte pad kan lezen.

```cmd safe
dir X:\
```

Wanneer je klaar bent met de werkzaamheden, verwijder je de virtuele stationsletter weer netjes met `/d`.

```cmd safe
subst X: /d
```

## Voorbeeld

Hieronder zie je de uitvoer van `subst` nadat twee lokale mappen zijn gekoppeld aan virtuele stationsletters.

```text output
V:\: => C:\Users\j.bakker\OneDrive - VoorbeeldBV\Archief\2026\Projectdocumentatie
X:\: => C:\Projecten\KlantA\2026\Financieel\LegacyExport\Data
```

Via `X:\facturen.csv` bereikt de applicatie nu hetzelfde bestand als via het veel langere volledige pad, zonder dat je bestanden hoeft te verplaatsen of te kopiëren.

## Veelvoorkomende fouten

- **Koppeling is verdwenen na herstart**: `subst` is bewust tijdelijk. Heb je een permanente lokale koppeling nodig, plaats het commando dan in een aanmeldscript van de gebruiker of gebruik een SMB-loopbackkoppeling (`net use X: \\localhost\...`).
- **Koppeling niet zichtbaar in een verhoogde (admin) sessie**: door UAC draaien standaard- en administratorprocessen in aparte logon-sessies. Maak de `subst`-koppeling aan in dezelfde context als waarin de applicatie draait.
- **Prullenbak werkt anders op een `subst`-schijf**: bestanden die je via een virtuele `subst`-stationsletter verwijdert, worden vaak direct permanent gewist in plaats van naar de Prullenbak verplaatst. Wees extra voorzichtig met verwijderen op `X:`.
- **Een al bezette stationsletter kiezen**: als `X:` al in gebruik is door een netwerkshare of USB-schijf, geeft `subst` de melding *Ongeldige parameter - X:*. Kies altijd een vrije letter.

## Controle achteraf

Controleer via PowerShell of de virtuele stationsletter actief is (of na `/d` daadwerkelijk is verwijderd).

```powershell safe
# Actieve subst-koppelingen en beschikbaarheid van X:\ controleren
subst
Test-Path "X:\"
```
