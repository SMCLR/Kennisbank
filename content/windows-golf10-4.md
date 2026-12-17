---
id: win-ps-get-ciminstance-hardware-bios-serial
title: Serienummer, BIOS-versie, TPM, geheugenslots en schijfgezondheid opvragen met Get-CimInstance
category: windows
subcategory: PowerShell op de client
description: Inventariseer hardware-eigenschappen zoals serienummer, BIOS-versie, TPM-status, bezette RAM-slots en schijfstatus op Windows 10/11 met Get-CimInstance.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, CIM, WMI]
tags: [get-ciminstance, bios, serienummer, tpm, geheugenslots, hardware-inventarisatie, win32_bios, win32_physicalmemory, powershell, clientbeheer]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-wmic-vervanging-get-ciminstance-client, windows-powershell-get-computerinfo-systeemanalyse, win-ps-get-physicaldisk-smart-gezondheid]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor garantieaanvragen, Windows 11-compatibiliteitscontroles of geheugenuitbreidingen moet je op een werkstation snel betrouwbare hardwaregegevens ophalen zonder de behuizing te openen of het BIOS in te gaan. `Get-CimInstance` is de moderne opvolger van `Get-WmiObject` en `wmic` en werkt zowel in Windows PowerShell 5.1 als PowerShell 7+. Met gerichte CIM-klassen verzamel je in enkele seconden het serienummer, de BIOS-versie, de TPM-status, het aantal bezette geheugenslots en de basisstatus van de schijven.

## Belangrijkste onderdelen en parameters

Elke hardwarecomponent op Windows is ondergebracht in een eigen CIM-klasse, meestal in de standaardnamespace `root\cimv2`. Voor TPM-informatie moet je expliciet de beveiligingsnamespace opgeven.

| CIM-klasse | Namespace | Belangrijkste eigenschappen | Toepassing |
| --- | --- | --- | --- |
| `Win32_BIOS` | `root\cimv2` | `SerialNumber`, `SMBIOSBIOSVersion`, `ReleaseDate` | Serienummer en BIOS-datum controleren |
| `Win32_ComputerSystem` | `root\cimv2` | `Manufacturer`, `Model`, `TotalPhysicalMemory` | Systeemmodel en totaal RAM-geheugen |
| `Win32_PhysicalMemory` | `root\cimv2` | `DeviceLocator`, `Capacity`, `Speed`, `PartNumber` | Bezette RAM-slots en modulegegevens |
| `Win32_Tpm` | `root\cimv2\Security\MicrosoftTpm` | `SpecVersion`, `IsEnabled_InitialValue`, `IsActivated_InitialValue` | TPM 2.0-geschiktheid (vereist adminrechten) |
| `Win32_DiskDrive` | `root\cimv2` | `Model`, `SerialNumber`, `Status`, `Size` | Fysieke schijven en basisstatus (`OK`/`Pred Fail`) |

## Stappenplan en commando's

Start met het ophalen van systeemmodel, serienummer, BIOS-informatie, geheugenmodules en schijven. Deze query's werken zonder verhoogde rechten.

```powershell safe
# Systeemmodel en BIOS-gegevens ophalen
$cs   = Get-CimInstance -ClassName Win32_ComputerSystem
$bios = Get-CimInstance -ClassName Win32_BIOS

[PSCustomObject]@{
    Fabrikant    = $cs.Manufacturer
    Model        = $cs.Model
    Serienummer  = $bios.SerialNumber
    BIOSVersie   = $bios.SMBIOSBIOSVersion
    BIOSDatum    = $bios.ReleaseDate.ToString('yyyy-MM-dd')
    TotaalRAM_GB = [math]::Round($cs.TotalPhysicalMemory / 1GB, 2)
}

# Geheugenslots en fysieke schijven inventariseren
Get-CimInstance -ClassName Win32_PhysicalMemory |
    Select-Object DeviceLocator, @{N='GrootteGB';E={[math]::Round($_.Capacity / 1GB, 0)}}, Speed, Manufacturer, PartNumber

Get-CimInstance -ClassName Win32_DiskDrive |
    Select-Object Model, SerialNumber, Status, @{N='GrootteGB';E={[math]::Round($_.Size / 1GB, 0)}}
```

Voor de TPM-status via `Win32_Tpm` open je PowerShell als administrator en geef je de juiste namespace mee.

```powershell admin
# TPM-versie en activatiestatus opvragen (administrator vereist)
Get-CimInstance -Namespace root\cimv2\Security\MicrosoftTpm -ClassName Win32_Tpm |
    Select-Object SpecVersion, IsEnabled_InitialValue, IsActivated_InitialValue, IsOwned_InitialValue
```

## Voorbeeld

Hieronder zie je een representatieve uitvoer op een zakelijke laptop met twee RAM-slots en één NVMe-schijf.

```text output
Fabrikant    : LENOVO
Model        : 21HD002MMH
Serienummer  : PF4A9K21
BIOSVersie   : N3QET45W (1.45 )
BIOSDatum    : 2025-09-14
TotaalRAM_GB : 16

DeviceLocator GrootteGB Speed Manufacturer PartNumber
============= ========= ===== ============ ==========
DIMM 0               16  4800 SK Hynix     HMCG78MEBSA095N

Model                        SerialNumber         Status GrootteGB
=====                        ============         ====== =========
SKHynix_HFS512GEJ9X125N      CYB8N412910408F12    OK           477
```

Uit deze uitvoer blijkt direct dat slechts één geheugenslot (`DIMM 0`) bezet is met 16 GB DDR5-4800 en dat de NVMe-schijf status `OK` rapporteert.

## Veelvoorkomende fouten

- **Access Denied bij `Win32_Tpm`**: de namespace `root\cimv2\Security\MicrosoftTpm` vereist een verhoogde PowerShell-sessie (Run as Administrator). Zonder adminrechten geeft `Get-CimInstance` een toegangsfout.
- **Lege `SerialNumber` op virtuele machines of zelfbouw-pc's**: sommige moederborden vullen het veld met `Default string` of `To be filled by O.E.M.`. Controleer dan ook `Win32_BaseBoard` voor het moederbordserienummer.
- **Verkeerde eenheid bij `Capacity` of `Size`**: CIM rapporteert geheugen en schijfgrootte in bytes. Deel door `1GB` en rond af met `[math]::Round()` om leesbare waarden te krijgen.
- **Verouderd `Get-WmiObject` gebruiken in PowerShell 7+**: `Get-WmiObject` bestaat niet meer in PowerShell 7+. Gebruik altijd `Get-CimInstance`, dat in zowel 5.1 als 7+ werkt.

## Controle achteraf

Controleer of de opgehaalde waarden overeenkomen met de systeeminformatie in Windows (`msinfo32`) en valideer de TPM-status optioneel met de ingebouwde TPM-cmdlet.

```powershell admin
# Cross-check van TPM-status en aantal fysieke geheugenslots op het moederbord
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, TpmActivated
Get-CimInstance -ClassName Win32_PhysicalMemoryArray | Select-Object MemoryDevices, MaxCapacity
```

---
id: win-ps-get-physicaldisk-smart-gezondheid
title: Schijfgezondheid, temperatuur en slijtage (Wear) uitlezen met Get-PhysicalDisk en Get-StorageReliabilityCounter
category: windows
subcategory: PowerShell op de client
description: Lees SMART-betrouwbaarheidstellers zoals temperatuur, SSD-slijtage (Wear) en lees- of schrijffouten uit op Windows-clients met Get-PhysicalDisk en Get-StorageReliabilityCounter.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Storage, SMART]
tags: [get-physicaldisk, get-storagereliabilitycounter, smart, ssd, slijtage, wear, temperatuur, schijfgezondheid, storage, powershell]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-powershell-get-volume-partition-schijfbeheer, win-ps-get-ciminstance-hardware-bios-serial, win-ps-wmi-get-counter-live-bottlenecks]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een verslechterende SSD of harde schijf veroorzaakt vaak eerst vage klachten zoals haperingen, trage opstarttijden of spontane blauwe schermen voordat de schijf volledig uitvalt. Met de ingebouwde `Storage`-module in Windows 10 en 11 kun je zonder externe SMART-tools de gezondheidstoestand, temperatuur, slijtagepercentage (`Wear`), bedrijfsuren en niet-corrigeerbare lees- of schrijffouten direct vanuit PowerShell uitlezen.

## Belangrijkste onderdelen en parameters

`Get-PhysicalDisk` levert basisinformatie per fysieke schijf. Door de uitvoer door te sluizen naar `Get-StorageReliabilityCounter` haal je de onderliggende SMART- en NVMe-gezondheidstellers op.

| Cmdlet | Eigenschap | Betekenis | Aandachtspunt |
| --- | --- | --- | --- |
| `Get-PhysicalDisk` | `HealthStatus` | `Healthy`, `Warning` of `Unhealthy` | Bij `Warning`/`Unhealthy` direct back-up maken |
| `Get-PhysicalDisk` | `MediaType` / `BusType` | `SSD`, `HDD`, `NVMe`, `SATA`, `USB` | Bepaalt welke tellers beschikbaar zijn |
| `Get-StorageReliabilityCounter` | `Wear` | Slijtagepercentage van flashgeheugen (0-100) | Boven 80% vervanging inplannen |
| `Get-StorageReliabilityCounter` | `Temperature` / `TemperatureMax` | Actuele en maximale temperatuur in °C | NVMe boven 70 °C duidt op koelingsprobleem |
| `Get-StorageReliabilityCounter` | `ReadErrorsUncorrected` | Niet-herstelbare leesfouten | Elke waarde > 0 is een sterk waarschuwingssignaal |
| `Get-StorageReliabilityCounter` | `PowerOnHours` | Totaal aantal draaiuren van de schijf | Handig om leeftijd van de schijf in te schatten |

## Stappenplan en commando's

Open PowerShell als administrator. Zonder verhoogde rechten retourneert `Get-StorageReliabilityCounter` vaak lege velden of een toegangsweigering.

```powershell admin
# Basisoverzicht van alle fysieke schijven op het werkstation
Get-PhysicalDisk |
    Select-Object DeviceId, FriendlyName, MediaType, BusType, HealthStatus, OperationalStatus,
        @{N='GrootteGB';E={[math]::Round($_.Size / 1GB, 0)}} |
    Format-Table -AutoSize
```

Combineer vervolgens elke fysieke schijf met de bijbehorende betrouwbaarheidstellers in één overzichtelijke tabel.

```powershell admin
# Schijfgezondheid en SMART-tellers per schijf combineren
Get-PhysicalDisk | ForEach-Object {
    $disk = $_
    $rel  = $disk | Get-StorageReliabilityCounter -ErrorAction SilentlyContinue
    [PSCustomObject]@{
        DeviceId       = $disk.DeviceId
        Naam           = $disk.FriendlyName
        Status         = $disk.HealthStatus
        TempC          = $rel.Temperature
        MaxTempC       = $rel.TemperatureMax
        WearPct        = $rel.Wear
        LeesFouten     = $rel.ReadErrorsUncorrected
        SchrijfFouten  = $rel.WriteErrorsUncorrected
        Draaiuren      = $rel.PowerOnHours
    }
} | Format-Table -AutoSize
```

## Voorbeeld

Hieronder zie je een voorbeeld van een werkstation met een gezonde NVMe-systeemschijf en een oudere secundaire SATA-SSD die bijna aan vervanging toe is.

```text output
DeviceId Naam                    Status  TempC MaxTempC WearPct LeesFouten SchrijfFouten Draaiuren
======== ====                    ======  ===== ======== ======= ========== ============= =========
0        Samsung SSD 980 PRO 1TB Healthy    41       58       6          0             0      4820
1        Crucial MX500 500GB     Warning    37       49      89          4             0     26410
```

Schijf 1 heeft een slijtage van 89%, 4 niet-corrigeerbare leesfouten en de status `Warning`. Dit is een directe aanleiding om data veilig te stellen en de SSD te vervangen.

## Veelvoorkomende fouten

- **PowerShell niet als administrator gestart**: zonder verhoogde rechten mag Windows de SMART-tellers via de opslagdriver niet uitlezen en blijven `Temperature`, `Wear` en fouttellers leeg.
- **RAID-controller of Intel VMD/RST blokkeert SMART-doorgifte**: achter sommige hardware-RAID-controllers of oudere Intel RST-drivers worden individuele schijven afgeschermd en toont `Get-StorageReliabilityCounter` geen `Wear` of temperatuur.
- **Externe USB-schijven ondersteunen geen passthrough**: veel USB-naar-SATA-bruggen geven geen SMART-commando's door, waardoor tellers leeg blijven ondanks een gezonde schijf.
- **Alleen op `HealthStatus` vertrouwen**: een schijf kan nog `Healthy` melden terwijl `Wear` al op 90% staat of de temperatuur structureel boven 75 °C uitkomt. Bekijk daarom altijd beide cmdlets samen.

## Controle achteraf

Controleer bij waarschuwingen ook het Windows-gebeurtenislogboek (`System`) op schijf- en NTFS-fouten van de afgelopen 7 dagen om te zien of het besturingssysteem al I/O-fouten heeft geregistreerd.

```powershell admin
# Recente schijf- en NTFS-waarschuwingen uit het System-logboek ophalen
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'disk', 'Ntfs', 'stornvme'
    Level        = 2, 3
    StartTime    = (Get-Date).AddDays(-7)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, ProviderName, Id, Message -First 10
```

---
id: win-ps-get-appxpackage-provisioned-beheer
title: Vooraf geïnstalleerde Store-apps (Get-AppxProvisionedPackage) inventariseren voor nieuwe gebruikersprofielen
category: windows
subcategory: PowerShell op de client
description: Inventariseer en beheer vooraf geprovisioneerde Microsoft Store-apps in Windows 10/11 met Get-AppxProvisionedPackage zodat nieuwe gebruikersprofielen schoon worden aangemaakt.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, AppX, DISM]
tags: [get-appxprovisionedpackage, remove-appxprovisionedpackage, get-appxpackage, store-apps, appx, gebruikersprofiel, imagebeheer, powershell, windows-11]
wp: [B1-K1-W1, P2-K2-W1]
related: [windows-appx-standaardapps-verwijderen-herstellen-powershell, windows-powershell-export-csv-client-rapportage, win-ps-out-gridview-format-table-uitvoer]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Windows 10 en 11 worden Microsoft Store-apps op twee niveaus beheerd: per bestaand gebruikersprofiel (`Get-AppxPackage`) en op systeemniveau als geprovisioneerd pakket (`Get-AppxProvisionedPackage`). Wanneer je een ongewenste consumentenapp alleen met `Remove-AppxPackage` verwijdert, krijgt elke nieuwe gebruiker die zich op de pc aanmeldt de app toch weer automatisch geïnstalleerd. Door geprovisioneerde pakketten te inventariseren en gericht op te schonen, houd je nieuwe profielen op gedeelde werkstations en images overzichtelijk.

## Belangrijkste onderdelen en parameters

Het verschil tussen geïnstalleerde en geprovisioneerde pakketten is cruciaal bij werkplekbeheer.

| Cmdlet | Bereik | Parameter | Functie |
| --- | --- | --- | --- |
| `Get-AppxProvisionedPackage` | Windows-image (nieuwe profielen) | `-Online` | Leest het actieve besturingssysteem uit |
| `Remove-AppxProvisionedPackage` | Windows-image (nieuwe profielen) | `-Online -PackageName` | Voorkomt installatie bij toekomstige gebruikers |
| `Get-AppxPackage` | Bestaande gebruikersprofielen | `-AllUsers` | Toont geïnstalleerde apps voor alle profielen |
| `Remove-AppxPackage` | Bestaande gebruikersprofielen | `-AllUsers -Package` | Verwijdert de app uit bestaande profielen |

## Stappenplan en commando's

Open PowerShell als administrator en maak eerst een volledig overzicht van alle geprovisioneerde Store-apps op de client.

```powershell admin
# Alle geprovisioneerde Store-apps op het huidige systeem inventariseren
Get-AppxProvisionedPackage -Online |
    Sort-Object DisplayName |
    Select-Object DisplayName, Version, PackageName |
    Format-Table -AutoSize
```

Wil je de lijst bewaren voor documentatie of vergelijking tussen images, exporteer deze dan eerst naar CSV voordat je iets verwijdert.

```powershell admin
# Inventarisatie exporteren naar CSV als nulmeting
Get-AppxProvisionedPackage -Online |
    Select-Object DisplayName, Version, PackageName, Architecture |
    Export-Csv -Path "C:\Temp\ProvisionedApps-$env:COMPUTERNAME.csv" -NoTypeInformation -Encoding UTF8
```

Verwijder daarna uitsluitend specifieke, niet-essentiële apps (zoals consumentengames of promotie-apps) zowel uit het image als uit bestaande profielen. Laat systeemcomponenten zoals `Microsoft.WindowsStore`, `Microsoft.DesktopAppInstaller` en `Microsoft.VCLibs*` altijd intact.

```powershell change admin
# Voorbeeld: een specifieke ongewenste app uit provisioning én bestaande profielen verwijderen
$appNaam = "Microsoft.BingNews"

# 1. Verwijderen uit provisioning (voor nieuwe gebruikers)
Get-AppxProvisionedPackage -Online |
    Where-Object { $_.DisplayName -eq $appNaam } |
    Remove-AppxProvisionedPackage -Online

# 2. Verwijderen voor bestaande gebruikersprofielen
Get-AppxPackage -AllUsers -Name $appNaam |
    Remove-AppxPackage -AllUsers
```

## Voorbeeld

Hieronder zie je een fragment van de uitvoer van `Get-AppxProvisionedPackage -Online` op een standaard Windows 11-client.

```text output
DisplayName                      Version           PackageName
===========                      =======           ===========
Microsoft.BingNews               4.55.62231.0      Microsoft.BingNews_4.55.62231.0_neutral_~_8wekyb3d8bbwe
Microsoft.DesktopAppInstaller    1.23.1911.0       Microsoft.DesktopAppInstaller_2024.719.2248.0_neutral_~_8wekyb3d8bbwe
Microsoft.WindowsCalculator      11.2405.2.0       Microsoft.WindowsCalculator_2024.2405.2.0_neutral_~_8wekyb3d8bbwe
Microsoft.WindowsNotepad         11.2405.13.0      Microsoft.WindowsNotepad_11.2405.13.0_neutral_~_8wekyb3d8bbwe
Microsoft.WindowsStore           22405.1401.1.0    Microsoft.WindowsStore_22405.1401.1.0_neutral_~_8wekyb3d8bbwe
```

Let op dat `PackageName` de volledige pakketnaam inclusief versie en uitgever-ID bevat, die je nodig hebt voor `Remove-AppxProvisionedPackage`.

## Veelvoorkomende fouten

- **Kritieke runtime- of systeemapps verwijderen**: het verwijderen van `Microsoft.VCLibs*`, `Microsoft.UI.Xaml*`, `Microsoft.DesktopAppInstaller` (winget) of `Microsoft.SecHealthUI` beschadigt Windows-onderdelen of andere Store-apps. Gebruik nooit brede wildcards zoals `Get-AppxProvisionedPackage -Online | Remove-AppxProvisionedPackage -Online`.
- **Alleen `Remove-AppxPackage` uitvoeren zonder provisioning op te schonen**: de app verdwijnt bij de huidige gebruiker, maar verschijnt direct weer bij het eerste aanmelden van een nieuw account.
- **Vergeten `-Online` mee te geven**: `Get-AppxProvisionedPackage` is een DISM-cmdlet en vereist óf `-Online` (actieve Windows) óf `-Path` (gemounte WIM-image).
- **Grote feature-updates zetten apps terug**: na een Windows-onderdelenupdate kunnen standaardapps opnieuw worden geprovisioneerd. Documenteer je opschoonscript of beheer dit via Intune.

## Controle achteraf

Controleer na het verwijderen of het pakket zowel uit de provisioninglijst als uit alle bestaande gebruikersprofielen is verdwenen.

```powershell admin
# Verifiëren dat de app niet meer geprovisioneerd of geïnstalleerd is
$appNaam = "Microsoft.BingNews"
Get-AppxProvisionedPackage -Online | Where-Object { $_.DisplayName -eq $appNaam }
Get-AppxPackage -AllUsers -Name $appNaam
```

---
id: win-ps-test-computersecurechannel-domein
title: Domein-trust van een Windows-werkstation testen en herstellen met Test-ComputerSecureChannel
category: windows
subcategory: PowerShell op de client
description: Controleer en herstel een verbroken vertrouwensrelatie tussen een Windows-werkstation en Active Directory zonder herstart met Test-ComputerSecureChannel.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Active Directory, Kerberos]
tags: [test-computersecurechannel, trust-relationship, vertrouwensrelatie, active-directory, domein, secure-channel, computeraccount, nltest, powershell]
wp: [B1-K2-W2, B1-K1-W3]
related: [win-ps-get-ciminstance-hardware-bios-serial, win-ps-get-nettcpsettings-tcp-verbindingen, windows-powershell-get-computerinfo-systeemanalyse]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-werkstation lange tijd offline is geweest, is teruggezet vanuit een oude snapshot of een computeraccount-wachtwoordmismatch heeft, krijgen gebruikers bij het aanmelden de melding: *"De vertrouwensrelatie tussen dit werkstation en het primaire domein is mislukt"*. Vroeger moest je de pc uit het domein halen, herstarten en opnieuw lid maken. Met `Test-ComputerSecureChannel` test en herstel je dit beveiligde kanaal direct vanuit PowerShell, meestal zonder herstart en zonder het computerobject in Active Directory te verliezen.

## Belangrijkste onderdelen en parameters

`Test-ComputerSecureChannel` controleert via de Netlogon-service of het werkstation zich succesvol kan authenticeren bij een domain controller met zijn computeraccount-wachtwoord.

| Parameter | Type | Functie |
| --- | --- | --- |
| `-Verbose` | Switch | Toont uitgebreide statusinformatie, inclusief met welke domain controller is getest |
| `-Repair` | Switch | Reset het computeraccount-wachtwoord en herstelt de trust met de domain controller |
| `-Credential` | PSCredential | Domeinaccount met rechten om het computeraccount in AD te resetten |
| `-Server` | String | Forceert de test of reparatie tegen een specifieke domain controller |

## Stappenplan en commando's

Meld je bij een verbroken trust lokaal aan op het werkstation (met een lokaal administratoraccount, bijv. `.\Beheerder`, of via een gecachte aanmelding zonder netwerk en sluit daarna het netwerk of de VPN aan). Controleer eerst of de client wel lid is van het domein en een domain controller kan bereiken.

```powershell safe
# Domeinlidmaatschap en huidige status van het beveiligde kanaal controleren
Get-CimInstance -ClassName Win32_ComputerSystem | Select-Object Name, PartOfDomain, Domain
Test-ComputerSecureChannel -Verbose
```

Geeft `Test-ComputerSecureChannel` de uitvoer `False` terug, herstel het kanaal dan met `-Repair` en een domeinaccount dat rechten heeft om het computerobject in Active Directory te wijzigen.

```powershell change admin
# Vertrouwensrelatie herstellen met domeinbeheerder-credentials
$cred = Get-Credential
Test-ComputerSecureChannel -Repair -Credential $cred -Verbose
```

Als de client meerdere domain controllers ziet en replicatie vertraagd is, kun je expliciet de PDC Emulator of een specifieke DC opgeven.

```powershell change admin
# Herstel forceren tegen een specifieke domain controller
Test-ComputerSecureChannel -Repair -Server "dc01.bedrijf.local" -Credential $cred -Verbose
```

## Voorbeeld

Hieronder zie je eerst een falende test en daarna een geslaagde reparatie met `-Verbose`.

```text output
PS C:\Windows\system32> Test-ComputerSecureChannel -Verbose
VERBOSE: Performing the operation "Test-ComputerSecureChannel" on target "WS-FIN-014".
False

PS C:\Windows\system32> Test-ComputerSecureChannel -Repair -Credential $cred -Verbose
VERBOSE: Performing the operation "Test-ComputerSecureChannel" on target "WS-FIN-014".
VERBOSE: The secure channel between the local computer and the domain bedrijf.local is in good condition.
True
```

Zodra `True` verschijnt, is het computeraccount-wachtwoord weer gesynchroniseerd tussen het werkstation en Active Directory en kunnen domeingebruikers zich direct weer aanmelden.

## Veelvoorkomende fouten

- **Geen netwerk- of VPN-verbinding met een domain controller**: `Test-ComputerSecureChannel` faalt altijd met `False` als de client geen DC kan bereiken (bijvoorbeeld bij thuiswerken zonder VPN). Controleer eerst DNS en poort 389/445 richting de DC.
- **Onvoldoende rechten op het computerobject in AD**: het opgegeven `-Credential`-account moet het recht *Reset Password* hebben op het computerobject in de betreffende OU, anders weigert AD de reparatie.
- **Tijdsverschil groter dan 5 minuten**: bij een grote klokafwijking faalt Kerberos-authenticatie, wat lijkt op een trust-probleem. Controleer de tijd met `w32tm /query /status`.
- **Dubbele computernaam in het domein**: als twee machines (bijv. een gekloonde VM) dezelfde naam gebruiken, overschrijven ze elkaars computerwachtwoord steeds opnieuw. De trust breekt dan na korte tijd weer.

## Controle achteraf

Verifieer na de reparatie zowel via PowerShell als met `nltest` welke domain controller het beveiligde kanaal bevestigt, en laat de gebruiker opnieuw aanmelden.

```powershell admin
# Definitieve controle van het herstelde kanaal en de actieve DC
Test-ComputerSecureChannel -Verbose
nltest /sc_query:bedrijf.local
```

---
id: win-ps-get-nettcpsettings-tcp-verbindingen
title: Actieve TCP-verbindingen, luisterende poorten en gekoppelde processen analyseren met Get-NetTCPConnection
category: windows
subcategory: PowerShell op de client
description: Analyseer actieve TCP-sessies, openstaande luisterpoorten en de bijbehorende Windows-processen als gestructureerde objecten met Get-NetTCPConnection.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Netwerk, TCP/IP]
tags: [get-nettcpconnection, tcp, poorten, listen, established, netstat, owningprocess, netwerkdiagnose, powershell, clientbeheer]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-cmd-netstat-poorten-processen-client, windows-powershell-get-process-cpu-geheugen-top, win-ps-out-gridview-format-table-uitvoer]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij netwerkstoringen, poortconflicten of verdachte uitgaande verbindingen op een werkstation moet je snel zien welke applicaties netwerkpoorten openhouden of actief communiceren met externe servers. Waar `netstat -ano` platte tekst teruggeeft die lastig te filteren is, levert `Get-NetTCPConnection` uit de ingebouwde `NetTCPIP`-module echte PowerShell-objecten. Daarmee filter je direct op status, poortnummer of IP-adres en koppel je het proces-ID (`OwningProcess`) rechtstreeks aan de procesnaam en het uitvoerbare pad.

## Belangrijkste onderdelen en parameters

Met de filters van `Get-NetTCPConnection` beperk je de uitvoer direct tot relevante verbindingen.

| Parameter / Eigenschap | Voorbeeldwaarde | Betekenis |
| --- | --- | --- |
| `-State` | `Listen`, `Established`, `TimeWait`, `CloseWait` | Filtert op verbindingsstatus |
| `-LocalPort` | `443`, `3389`, `8080` | Filtert op lokale poort |
| `-RemotePort` | `443`, `445`, `53` | Filtert op doelpoort op de externe host |
| `-RemoteAddress` | `10.10.5.20` | Filtert op een specifiek extern IP-adres |
| `OwningProcess` | `4812` | Proces-ID (PID) van de applicatie achter de socket |

## Stappenplan en commando's

Begin met het opvragen van alle poorten waarop het werkstation lokaal luistert (`Listen`), inclusief de naam van het bijbehorende proces.

```powershell safe
# Alle luisterende TCP-poorten met procesnaam tonen
Get-NetTCPConnection -State Listen |
    Sort-Object LocalPort |
    Select-Object LocalAddress, LocalPort, OwningProcess,
        @{N='Proces';E={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}} |
    Format-Table -AutoSize
```

Voor het opsporen van actieve externe verbindingen filter je op `-State Established` en sluit je lokale loopback-adressen (`127.0.0.1` en `::1`) uit.

```powershell safe
# Actieve externe TCP-verbindingen met procesnaam en uitvoerbaar pad (admin toont alle paden)
Get-NetTCPConnection -State Established |
    Where-Object { $_.RemoteAddress -notin '127.0.0.1', '::1' } |
    Select-Object LocalPort, RemoteAddress, RemotePort, OwningProcess,
        @{N='Proces';E={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}} |
    Sort-Object Proces |
    Format-Table -AutoSize
```

Om een specifiek poortconflict te onderzoeken — bijvoorbeeld waarom een lokale ontwikkelserver poort 8080 niet kan openen — filter je direct op `-LocalPort`.

```powershell safe
# Controleren welk proces poort 8080 bezet houdt
Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue |
    Select-Object LocalAddress, LocalPort, State, OwningProcess,
        @{N='Proces';E={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}}
```

## Voorbeeld

Hieronder zie je de uitvoer bij het analyseren van actieve externe TCP-verbindingen op een Windows 11-werkstation.

```text output
LocalPort RemoteAddress  RemotePort OwningProcess Proces
========= =============  ========== ============= ======
    51422 20.190.159.4          443          6412 msedge
    51488 52.113.194.132        443          9180 ms-teams
    51501 10.20.4.15            445             4 System
    51519 10.20.4.12            389           712 lsass
```

Je ziet direct dat PID 4 (`System`) een SMB-sessie (poort 445) openhoudt naar de bestandsserver `10.20.4.15` en `lsass` via LDAP (poort 389) communiceert met de domain controller.

## Veelvoorkomende fouten

- **Foutmelding wanneer geen verbinding op een poort bestaat**: `Get-NetTCPConnection -LocalPort 8080` gooit een fout als er niets op poort 8080 luistert. Gebruik `-ErrorAction SilentlyContinue` in scripts om dit netjes af te vangen.
- **Lege procespaden bij systeemprocessen**: zonder administratorrechten geeft `Get-Process` wel vaak de `ProcessName`, maar niet het volledige `Path` voor processen van andere gebruikers of `SYSTEM`. Start PowerShell als administrator voor volledige padinformatie.
- **UDP-verkeer over het hoofd zien**: `Get-NetTCPConnection` toont uitsluitend TCP. Voor DNS, DHCP, NTP of QUIC (UDP) gebruik je de zuster-cmdlet `Get-NetUDPEndpoint`.
- **Veel `TimeWait`-verbindingen verkeerd interpreteren**: verbindingen in `TimeWait` zijn al gesloten en wachten kort op vertraagde pakketten. Alleen een extreem hoog aantal (duizenden) duidt op poortuitputting.

## Controle achteraf

Tel tot slot het aantal verbindingen per status en controleer of een afgesloten service of geblokkeerde poort inderdaad niet meer in de lijst voorkomt.

```powershell safe
# Aantal TCP-verbindingen per status samenvatten
Get-NetTCPConnection | Group-Object -Property State | Select-Object Name, Count | Sort-Object Count -Descending
```

---
id: win-ps-get-authenticode-signature-bestanden
title: Digitale handtekeningen van executables, DLL's en scripts verifiëren met Get-AuthenticodeSignature
category: windows
subcategory: PowerShell op de client
description: Controleer de herkomst en integriteit van executables, DLL-bestanden en PowerShell-scripts op Windows met Get-AuthenticodeSignature.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Beveiliging, PKI]
tags: [get-authenticodesignature, digitale-handtekening, code-signing, certificaat, integriteit, beveiliging, exe, dll, ps1, powershell]
wp: [B1-K2-W2, B1-K1-W3]
related: [windows-systeembestand-hash-controleren-get-filehash, win-ps-get-nettcpsettings-tcp-verbindingen, win-ps-out-gridview-format-table-uitvoer]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je een gedownload installatiebestand, hulpprogramma of PowerShell-script op een werkstation uitvoert — of wanneer je een verdacht proces onderzoekt — wil je zeker weten wie het bestand heeft uitgegeven en of het tussentijds niet is aangepast. Met `Get-AuthenticodeSignature` controleer je de Authenticode-handtekening van `.exe`, `.dll`, `.msi`, `.cab`, `.ps1` en `.psm1`-bestanden rechtstreeks vanuit PowerShell, inclusief de geldigheid van het certificaat en de naam van de uitgever.

## Belangrijkste onderdelen en parameters

`Get-AuthenticodeSignature` geeft een `Signature`-object terug met een duidelijke status en het gebruikte ondertekeningscertificaat.

| Eigenschap | Mogelijke waarde | Betekenis |
| --- | --- | --- |
| `Status` | `Valid` | Handtekening is geldig, bestand is ongewijzigd en certificaat wordt vertrouwd |
| `Status` | `NotSigned` | Bestand bevat geen digitale handtekening |
| `Status` | `HashMismatch` | Bestand is gewijzigd na ondertekening (hoog risico op manipulatie of corruptie) |
| `Status` | `NotTrusted` | Handtekening klopt technisch, maar het root-certificaat wordt niet vertrouwd |
| `SignerCertificate.Subject` | `CN=Microsoft Corporation, ...` | Naam van de organisatie die het bestand heeft ondertekend |
| `TimeStamperCertificate` | Certificaatobject | Bewijst dat de handtekening geldig was op het moment van ondertekenen |

## Stappenplan en commando's

Controleer eerst één specifiek bestand en toon de status, de uitgever en de vervaldatum van het certificaat.

```powershell safe
# Digitale handtekening van één executable controleren
Get-AuthenticodeSignature -FilePath "C:\Windows\System32\notepad.exe" |
    Select-Object Path, Status, StatusMessage,
        @{N='Uitgever';E={$_.SignerCertificate.Subject}},
        @{N='GeldigTot';E={$_.SignerCertificate.NotAfter}}
```

Om een hele map (bijvoorbeeld een gedownloade toolset of een scriptmap) te scannen op niet-ondertekende of gemanipuleerde bestanden, combineer je `Get-ChildItem` met `Get-AuthenticodeSignature`.

```powershell safe
# Alle executables, DLL's en scripts in een map controleren op handtekeningstatus
Get-ChildItem -Path "C:\Tools" -Include *.exe, *.dll, *.ps1 -Recurse -ErrorAction SilentlyContinue |
    Get-AuthenticodeSignature |
    Select-Object @{N='Bestand';E={Split-Path $_.Path -Leaf}}, Status,
        @{N='Uitgever';E={$_.SignerCertificate.Subject}} |
    Format-Table -AutoSize
```

Je kunt ook snel filteren op uitsluitend afwijkende bestanden (`Status -ne 'Valid'`) om verdachte of ongetekende onderdelen direct naar boven te halen.

```powershell safe
# Alleen niet-geldige of ongetekende bestanden in een map tonen
Get-ChildItem -Path "C:\Tools" -Include *.exe, *.dll, *.ps1 -Recurse -ErrorAction SilentlyContinue |
    Get-AuthenticodeSignature |
    Where-Object { $_.Status -ne 'Valid' } |
    Select-Object Path, Status, StatusMessage
```

## Voorbeeld

Hieronder zie je een voorbeeld van een controle op een map met een officieel Microsoft-hulpprogramma en twee lokale scripts.

```text output
Bestand         Status       Uitgever
=======         ======       ========
procexp64.exe   Valid        CN=Microsoft Corporation, O=Microsoft Corporation, L=Redmond, S=Washington, C=US
cleanup.ps1     NotSigned
helper.dll      HashMismatch CN=Contoso Software B.V., O=Contoso Software B.V., C=NL
```

In dit voorbeeld is `procexp64.exe` betrouwbaar ondertekend door Microsoft, is `cleanup.ps1` een intern script zonder handtekening en is `helper.dll` aangepast ná ondertekening (`HashMismatch`), wat betekent dat je dit bestand niet mag uitvoeren.

## Veelvoorkomende fouten

- **Verwarren van `NotSigned` met `HashMismatch`**: een intern beheerscript dat nooit is ondertekend geeft `NotSigned`, wat verklaarbaar kan zijn. `HashMismatch` betekent dat een eerder ondertekend bestand is gewijzigd of beschadigd en vereist altijd nader onderzoek.
- **Catalogus-ondertekende Windows-bestanden**: sommige ingebouwde Windows-systeembestanden hebben geen ingesloten handtekening, maar worden geverifieerd via Windows-catalogusbestanden (`.cat`). `Get-AuthenticodeSignature` herkent catalogus-handtekeningen voor lokale systeembestanden, maar niet wanneer je het bestand los kopieert naar een andere pc.
- **Verlopen certificaat zonder tijdstempel**: als een ontwikkelaar zonder timestamp-server heeft ondertekend, wordt de handtekening ongeldig zodra het certificaat verloopt. Met een geldige `TimeStamperCertificate` blijft de handtekening geldig.
- **Bestand niet kunnen lezen door bestandsvergrendeling**: als een proces het bestand exclusief blokkeert, kan `Get-AuthenticodeSignature` een fout geven. Controleer dan eerst welk proces het bestand openhoudt.

## Controle achteraf

Combineer bij twijfel over een `NotSigned`-bestand de handtekeningcontrole altijd met een SHA256-hashcontrole via `Get-FileHash` om het bestand te vergelijken met de gepubliceerde checksum van de leverancier.

```powershell safe
# SHA256-hash opvragen ter aanvulling op de handtekeningcontrole
Get-FileHash -Path "C:\Tools\cleanup.ps1" -Algorithm SHA256
```

---
id: win-ps-get-clipboard-set-clipboard-workflows
title: Klembord-automatisering in PowerShell (Get-Clipboard, Set-Clipboard) voor snelle diagnose-exports
category: windows
subcategory: PowerShell op de client
description: Gebruik Get-Clipboard en Set-Clipboard in PowerShell om diagnostische uitvoer direct naar tickets te kopiëren of lijsten vanaf het klembord te verwerken.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [get-clipboard, set-clipboard, klembord, clipboard, automatisering, diagnose, ticket, out-string, powershell, workflow]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-export-csv-client-rapportage, win-ps-out-gridview-format-table-uitvoer, win-ps-get-ciminstance-hardware-bios-serial]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op de servicedesk of bij werkplekbeheer kopieer je voortdurend diagnose-uitvoer naar een ticketsysteem, of ontvang je een lijst met computernamen, IP-adressen of gebruikersnamen in een e-mail die je in PowerShell wilt controleren. Tekst handmatig selecteren in het consolevenster leidt vaak tot afgebroken regels en onleesbare opmaak. Met `Set-Clipboard` en `Get-Clipboard` stuur je gestructureerde PowerShell-uitvoer direct naar het Windows-klembord en lees je gekopieerde lijsten rechtstreeks in een pijplijn in.

## Belangrijkste onderdelen en parameters

Beide cmdlets zijn standaard aanwezig in Windows PowerShell 5.1 en PowerShell 7+ op Windows.

| Cmdlet | Parameter | Functie |
| --- | --- | --- |
| `Set-Clipboard` | `-Value` | Plaatst tekst of strings direct op het klembord |
| `Set-Clipboard` | `-Append` | Voegt nieuwe tekst toe onderaan de bestaande klembordinhoud |
| `Set-Clipboard` | `-PassThru` | Toont de gekopieerde tekst ook nog in het PowerShell-venster |
| `Get-Clipboard` | (standaard) | Leest klembordtekst regel voor regel als string-array |
| `Get-Clipboard` | `-Raw` | Leest de volledige klembordtekst als één enkele string |

## Stappenplan en commando's

Om een nette tabel rechtstreeks naar het klembord te sturen (bijvoorbeeld voor een incidentticket), formatteer je de objecten eerst naar tekst met `Format-Table -AutoSize` en `Out-String`.

```powershell safe
# Gestopte automatische services netjes opgemaakt naar het klembord kopiëren
Get-Service |
    Where-Object { $_.StartType -eq 'Automatic' -and $_.Status -ne 'Running' } |
    Select-Object Name, DisplayName, Status |
    Format-Table -AutoSize |
    Out-String |
    Set-Clipboard
```

Wil je de uitvoer juist plakken in Excel, zet de objecten dan om naar tab-gescheiden tekst met `ConvertTo-Csv -Delimiter "`t" -NoTypeInformation`. Excel plaatst elke waarde dan direct in de juiste kolom.

```powershell safe
# Netwerkadapters als Excel-vriendelijke kolommen op het klembord zetten
Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.InterfaceAlias -notlike 'Loopback*' } |
    Select-Object InterfaceAlias, IPAddress, PrefixLength |
    ConvertTo-Csv -Delimiter "`t" -NoTypeInformation |
    Set-Clipboard
```

Andersom kun je een lijst met gekopieerde hostnamen of IP-adressen (bijvoorbeeld uit een ticket) direct vanaf het klembord verwerken met `Get-Clipboard`.

```powershell safe
# Lijst met hostnamen vanaf het klembord lezen en bereikbaarheid testen
Get-Clipboard |
    ForEach-Object { $_.Trim() } |
    Where-Object { $_ -ne '' } |
    ForEach-Object {
        [PSCustomObject]@{
            Host       = $_
            Bereikbaar = Test-Connection -ComputerName $_ -Count 1 -Quiet
        }
    } | Format-Table -AutoSize
```

## Voorbeeld

Stel dat je drie hostnamen (`dc01.bedrijf.local`, `fs01.bedrijf.local`, `prn-02.bedrijf.local`) hebt gekopieerd met Ctrl+C en daarna het derde commando uitvoert.

```text output
Host               Bereikbaar
====               ==========
dc01.bedrijf.local       True
fs01.bedrijf.local       True
prn-02.bedrijf.local    False
```

Zonder een tijdelijk tekstbestand aan te maken heb je direct een overzicht dat je met `| Out-String | Set-Clipboard` meteen weer terug in het ticket kunt plakken.

## Veelvoorkomende fouten

- **Objecten rechtstreeks naar `Set-Clipboard` sturen zonder `Out-String`**: als je `Get-Service | Set-Clipboard` uitvoert, converteert PowerShell de objecten naar hun typenaam (zoals `System.ServiceProcess.ServiceController`) in plaats van de tabel. Gebruik altijd `Out-String` of `ConvertTo-Csv` vóór `Set-Clipboard`.
- **Onzichtbare spaties of lege regels bij `Get-Clipboard`**: tekst die uit een browser of e-mail komt bevat vaak voor- of naloopspaties. Gebruik daarom altijd `$_.Trim()` en filter lege regels weg.
- **Gevoelige gegevens op het klembord laten staan**: als je per ongeluk diagnose-uitvoer met gebruikersnamen of sleutels kopieert, blijft die op het klembord en mogelijk in de Windows Klembordgeschiedenis staan. Wis het klembord achteraf met `Set-Clipboard -Value $null`.
- **Gebruik in een niet-interactieve achtergrondtaak of WinRM-sessie**: `Get-Clipboard` en `Set-Clipboard` werken met het Windows-klembord van een lokale gebruikerssessie en zijn niet bedoeld voor headless remote-sessies zonder bureaublad.

## Controle achteraf

Controleer direct wat er op het klembord staat voordat je plakt in een ticket of e-mail, en wis het klembord als de taak klaar is.

```powershell safe
# Inhoud van het klembord controleren (eerste 10 regels)
Get-Clipboard | Select-Object -First 10

# Klembord legen na afloop van gevoelige diagnose
Set-Clipboard -Value $null
```

---
id: win-ps-register-itemproperty-hkcu-hklm
title: Windows-register veilig uitlezen, testen en aanpassen met Get-ItemProperty en Set-ItemProperty
category: windows
subcategory: PowerShell op de client
description: Lees, controleer en wijzig registersleutels in HKCU en HKLM veilig en herhaalbaar met Test-Path, Get-ItemProperty, New-ItemProperty en Set-ItemProperty.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Register]
tags: [get-itemproperty, set-itemproperty, new-itemproperty, register, registry, hkcu, hklm, test-path, powershell, clientbeheer]
wp: [B1-K1-W1, P2-K2-W1]
related: [register-veilig-wijzigen-powershell-backup, win-ps-get-appxpackage-provisioned-beheer, win-ps-get-ciminstance-hardware-bios-serial]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel Windows-instellingen voor Verkenner, updates, netwerkgedrag en beveiligingsbeleid worden opgeslagen in het Windows-register. Handmatig klikken in `regedit.exe` is foutgevoelig en lastig te herhalen op meerdere werkstations. PowerShell benadert het register via de ingebouwde drives `HKCU:\` (huidige gebruiker) en `HKLM:\` (lokale machine). Met `Test-Path`, `Get-ItemProperty`, `New-ItemProperty` en `Set-ItemProperty` lees je waarden betrouwbaar uit en pas je ze gecontroleerd aan.

## Belangrijkste onderdelen en parameters

Elke register-cmdlet heeft een specifieke rol. Het verschil tussen een sleutel (map) en een waarde (eigenschap binnen die sleutel) is essentieel.

| Cmdlet | Doel | Belangrijke parameters |
| --- | --- | --- |
| `Test-Path` | Controleert of een registersleutel bestaat | `-Path` |
| `Get-ItemProperty` | Leest alle of specifieke waarden uit een sleutel | `-Path`, `-Name` |
| `Get-ItemPropertyValue` | Geeft direct alleen de ruwe waarde terug | `-Path`, `-Name` |
| `New-Item` | Maakt een ontbrekende registersleutel aan | `-Path`, `-Force` |
| `New-ItemProperty` | Maakt een nieuwe waarde met expliciet datatype aan | `-Path`, `-Name`, `-Value`, `-PropertyType` (`DWord`, `String`, `QWord`) |
| `Set-ItemProperty` | Wijzigt een bestaande waarde | `-Path`, `-Name`, `-Value` |

## Stappenplan en commando's

Maak vóór elke wijziging eerst een back-up van de betreffende sleutel met `reg export` en controleer de huidige waarde met `Get-ItemProperty`.

```powershell safe
# Voorbeeld 1: Huidige instelling voor bestandsextensies in Verkenner uitlezen (HKCU)
$pad = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced"
Get-ItemProperty -Path $pad -Name "HideFileExt" | Select-Object HideFileExt
```

Maak daarna een back-up van de sleutel en pas de waarde aan (`0` toont bekende bestandsextensies in Windows Verkenner, wat bij beheer en beveiliging sterk wordt aanbevolen).

```powershell change
# Back-up maken en bestandsextensies zichtbaar maken voor de huidige gebruiker
reg export "HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" "C:\Temp\ExplorerAdvanced-backup.reg" /y

$pad = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced"
Set-ItemProperty -Path $pad -Name "HideFileExt" -Value 0
```

Wil je een nieuwe waarde onder `HKLM:\` aanmaken waarbij de sleutel mogelijk nog niet bestaat, controleer dan eerst met `Test-Path` en gebruik `New-ItemProperty` met `-PropertyType` en `-Force`. Hiervoor zijn administratorrechten vereist.

```powershell change admin
# Veilig een sleutel en DWORD-waarde onder HKLM aanmaken of bijwerken
$beleidPad = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU"

if (-not (Test-Path -Path $beleidPad)) {
    New-Item -Path $beleidPad -Force | Out-Null
}

New-ItemProperty -Path $beleidPad -Name "NoAutoRebootWithLoggedOnUsers" -Value 1 -PropertyType DWord -Force
```

## Voorbeeld

Hieronder zie je de uitvoer van het aanmaken en controleren van een registerwaarde met `Get-ItemPropertyValue`.

```text output
NoAutoRebootWithLoggedOnUsers : 1
PSPath                        : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU
PSParentPath                  : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate
PSChildName                   : AU
PSDrive                       : HKLM
```

Met `New-ItemProperty -Force` wordt de waarde aangemaakt als deze nog niet bestaat, of bijgewerkt met het juiste type (`DWord`) als deze al aanwezig is.

## Veelvoorkomende fouten

- **Verkeerd datatype door `Set-ItemProperty` op een nieuwe waarde**: als een waarde nog niet bestaat, maakt `Set-ItemProperty` deze vaak als `REG_SZ` (String) aan in plaats van `REG_DWORD`. Gebruik `New-ItemProperty -PropertyType DWord -Force` wanneer het type belangrijk is.
- **Geen administratorrechten bij schrijven naar `HKLM:\`**: lezen uit `HKLM:\` lukt meestal als gewone gebruiker, maar schrijven geeft *Requested registry access is not allowed*. Start PowerShell altijd verhoogd voor `HKLM:\`-wijzigingen.
- **Vergeten een ontbrekende sleutel eerst aan te maken**: `New-ItemProperty` faalt als het bovenliggende pad niet bestaat. Combineer daarom altijd met `if (-not (Test-Path $pad)) { New-Item -Path $pad -Force }`.
- **Verwachten dat elke wijziging direct actief is**: sommige `HKCU`-instellingen vereisen een herstart van `explorer.exe` of opnieuw aanmelden; sommige `HKLM`-beleidswaarden worden pas actief na `gpupdate /force` of een herstart van de betreffende service.

## Controle achteraf

Lees de aangepaste waarde direct terug met `Get-ItemPropertyValue` om te bevestigen dat de exacte waarde is weggeschreven.

```powershell safe
# Controleren of de waarde correct is ingesteld
Get-ItemPropertyValue -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" -Name "HideFileExt"
```

---
id: win-ps-wmi-get-counter-live-bottlenecks
title: Live CPU-, geheugen-, schijf- en netwerktellers op een client vastleggen met Get-Counter
category: windows
subcategory: PowerShell op de client
description: Meet realtime CPU-belasting, beschikbaar geheugen, schijfwachtrijen en netwerkverkeer op een Windows-client met Get-Counter om prestatieknelpunten aan te tonen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, PerfMon]
tags: [get-counter, performance-counters, bottleneck, cpu, geheugen, schijf, netwerk, prestatiemeter, diagnose, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-powershell-get-process-cpu-geheugen-top, win-ps-get-physicaldisk-smart-gezondheid, windows-powershell-export-csv-client-rapportage]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker klaagt dat een werkstation af en toe volledig vastloopt of traag reageert, biedt Taakbeheer alleen een momentopname. Met `Get-Counter` lees je rechtstreeks de Windows Performance Counters (dezelfde tellers als in `perfmon.exe`) uit over een instelbaar tijdsinterval. Zo verzamel je objectieve meetgegevens over CPU, vrij geheugen, schijfbelasting en netwerkverkeer en kun je de metingen direct opslaan als CSV voor verdere analyse.

## Belangrijkste onderdelen en parameters

`Get-Counter` werkt met tellerpaden (`\Object(Instantie)\Teller`) en ondersteunt zowel korte steekproeven als doorlopende metingen.

| Onderdeel / Tellerpad | Functie | Richtwaarde gezond werkstation |
| --- | --- | --- |
| `\Processor(_Total)\% Processor Time` | Totale CPU-belasting over alle kernen | Structureel onder 80% |
| `\Memory\Available MBytes` | Beschikbaar fysiek geheugen in MB | Minimaal 15-20% van totaal RAM |
| `\PhysicalDisk(_Total)\% Disk Time` | Percentage tijd dat de schijf actief bezig is | Onder 80% bij normaal gebruik |
| `\PhysicalDisk(_Total)\Avg. Disk Queue Length` | Gemiddeld aantal wachtende I/O-verzoeken | Structureel onder 2 |
| `\Network Interface(*)\Bytes Total/sec` | Totale netwerkdoorvoer per adapter | Vergelijken met linksnelheid |
| `-SampleInterval` / `-MaxSamples` | Interval in seconden en aantal metingen | Bijv. elke 2 seconden, 15 metingen |

## Stappenplan en commando's

Start met een korte live-meting van 5 steekproeven (om de 2 seconden) op de vier belangrijkste systeemtellers.

```powershell safe
# 5 live metingen (elke 2 seconden) van CPU, geheugen en schijfbelasting
$tellers = @(
    '\Processor(_Total)\% Processor Time'
    '\Memory\Available MBytes'
    '\PhysicalDisk(_Total)\% Disk Time'
    '\PhysicalDisk(_Total)\Avg. Disk Queue Length'
)

Get-Counter -Counter $tellers -SampleInterval 2 -MaxSamples 5 |
    ForEach-Object {
        $tijd = $_.Timestamp.ToString('HH:mm:ss')
        $_.CounterSamples | Select-Object @{N='Tijd';E={$tijd}}, Path, @{N='Waarde';E={[math]::Round($_.CookedValue, 2)}}
    } | Format-Table -AutoSize
```

Wil je een probleem vastleggen dat gedurende enkele minuten optreedt, schrijf de ruwe metingen dan direct weg naar een CSV-bestand met `Export-Counter`.

```powershell change
# 60 metingen (elke 5 seconden = 5 minuten) opslaan als CSV voor analyse
$tellers = @(
    '\Processor(_Total)\% Processor Time'
    '\Memory\Available MBytes'
    '\PhysicalDisk(_Total)\Avg. Disk Queue Length'
)

Get-Counter -Counter $tellers -SampleInterval 5 -MaxSamples 60 |
    Export-Counter -Path "C:\Temp\PerfLog-$env:COMPUTERNAME.csv" -FileFormat CSV -Force
```

## Voorbeeld

Hieronder zie je een fragment van de tabeluitvoer tijdens een piekbelasting op de schijf (bijvoorbeeld tijdens een virusscan of Windows Update).

```text output
Tijd     Path                                                      Waarde
====     ====                                                      ======
10:14:02 \\ws-adm-07\processor(_total)\% processor time             24.18
10:14:02 \\ws-adm-07\memory\available mbytes                      4128.00
10:14:02 \\ws-adm-07\physicaldisk(_total)\% disk time               98.45
10:14:02 \\ws-adm-07\physicaldisk(_total)\avg. disk queue length     6.32
```

In dit voorbeeld zijn CPU (24%) en vrij geheugen (4,1 GB) ruim voldoende, maar staat `% Disk Time` op 98,45% met een wachtrijlengte van 6,32. Het knelpunt ligt dus duidelijk bij schijf-I/O en niet bij de processor.

## Veelvoorkomende fouten

- **Nederlandstalige tellernamen op een NL-Windows-installatie**: `Get-Counter` gebruikt de taal van het besturingssysteem. Op een Nederlandstalige Windows kunnen Engelse paden zoals `\Memory\Available MBytes` een fout geven (*The specified object was not found*). Zoek de exacte lokale namen op met `Get-Counter -ListSet * | Select-Object CounterSetName`.
- **`% Disk Time` boven 100% op moderne SSD's**: doordat NVMe-schijven meerdere I/O-opdrachten parallel verwerken, kan `% Disk Time` boven 100% uitkomen. Kijk daarom altijd mede naar `Avg. Disk Queue Length` en `Avg. Disk sec/Read` (latentie).
- **Te kort `-SampleInterval` bij lange metingen**: meten op 1 seconde gedurende een uur levert enorme logbestanden en extra CPU-overhead op. Gebruik 5 tot 15 seconden voor langere observaties.
- **Vergeten dat `Get-Counter` niet standaard in PowerShell 7 op niet-Windows werkt**: `Get-Counter` is specifiek voor Windows en zit in `Microsoft.PowerShell.Diagnostics`.

## Controle achteraf

Controleer bij twijfel over beschikbare tellers de exacte namen op het werkstation en bekijk de eerste regels van het geëxporteerde CSV-bestand.

```powershell safe
# Beschikbare tellers in de categorie Processor of Geheugen opzoeken
(Get-Counter -ListSet Processor).Paths | Select-Object -First 10

# Controleren of het CSV-logbestand correct is aangemaakt
Import-Csv -Path "C:\Temp\PerfLog-$env:COMPUTERNAME.csv" | Select-Object -First 3
```

---
id: win-ps-out-gridview-format-table-uitvoer
title: PowerShell-uitvoer interactief filteren en netjes opmaken met Out-GridView, Format-Table en ConvertTo-Html
category: windows
subcategory: PowerShell op de client
description: Presenteer, filter en rapporteer PowerShell-resultaten overzichtelijk met Out-GridView, Format-Table en ConvertTo-Html zonder de pijplijn te breken.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, HTML]
tags: [out-gridview, format-table, convertto-html, uitvoer, opmaak, filteren, rapportage, pijplijn, powershell, clientbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-export-csv-client-rapportage, win-ps-get-clipboard-set-clipboard-workflows, win-ps-get-nettcpsettings-tcp-verbindingen]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

PowerShell-commando's leveren vaak tientallen kolommen en honderden rijen op, waardoor tekst in het consolevenster wordt afgekapt met `...` of onoverzichtelijk voorbij scrolt. Door bewust te kiezen tussen `Format-Table` voor snelle consoleweergave, `Out-GridView` voor interactief zoeken en filteren, en `ConvertTo-Html` voor deelbare rapportages maak je elke diagnose-uitvoer direct bruikbaar voor collega's en eindgebruikers.

## Belangrijkste onderdelen en parameters

Elke opmaak-cmdlet heeft een eigen toepassing en positie in de pijplijn.

| Cmdlet | Doel | Belangrijke parameters | Pijplijnregel |
| --- | --- | --- | --- |
| `Format-Table` | Compacte tabelweergave in de console | `-AutoSize`, `-Wrap`, `-Property` | Altijd pas aan het einde ("Format Right") |
| `Format-List` | Alle eigenschappen onder elkaar tonen | `-Property *` | Ideaal bij veel kolommen of lange waarden |
| `Out-GridView` | Interactief grafisch venster met zoekbalk | `-Title`, `-PassThru`, `-OutputMode` | Met `-PassThru` kun je selectie doorsturen |
| `ConvertTo-Html` | Genereert een HTML-rapport met tabel | `-Title`, `-PreContent`, `-Head` | Schrijf weg met `Out-File` of `Set-Content` |

## Stappenplan en commando's

Gebruik `Format-Table -AutoSize -Wrap` om afgekapte kolommen in de console te voorkomen. Selecteer eerst alleen de relevante eigenschappen met `Select-Object`.

```powershell safe
# Compacte en leesbare tabel in de console zonder afgekapte waarden
Get-Service |
    Where-Object { $_.Status -eq 'Running' } |
    Select-Object Name, DisplayName, StartType |
    Format-Table -AutoSize -Wrap
```

Met `Out-GridView` open je een interactief Windows-venster waarin je live kunt sorteren en filteren zonder het commando opnieuw uit te voeren. Met `-PassThru` kun je zelfs geselecteerde items terugsturen naar de pijplijn.

```powershell safe
# Interactief zoeken in recente fouten uit het System-logboek
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Level = 2; StartTime = (Get-Date).AddDays(-3) } -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, ProviderName, Id, Message |
    Out-GridView -Title "Systeemfouten laatste 3 dagen"
```

Voor een netjes opgemaakt HTML-rapport dat je kunt delen met een collega of leidinggevende, gebruik je `ConvertTo-Html` met een eenvoudige CSS-stijl.

```powershell change
# Systeemrapport van schijfvolumes genereren als HTML-pagina
$stijl = @"
<style>
  body { font-family: Segoe UI, sans-serif; margin: 20px; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; }
  th { background-color: #1f4e79; color: white; }
</style>
"@

Get-Volume |
    Where-Object { $_.DriveLetter } |
    Select-Object DriveLetter, FileSystemLabel, HealthStatus,
        @{N='GrootteGB';E={[math]::Round($_.Size / 1GB, 1)}},
        @{N='VrijGB';E={[math]::Round($_.SizeRemaining / 1GB, 1)}} |
    ConvertTo-Html -Title "Schijfrapport $env:COMPUTERNAME" -Head $stijl -PreContent "<h1>Schijfrapport $env:COMPUTERNAME</h1>" |
    Set-Content -Path "C:\Temp\Schijfrapport-$env:COMPUTERNAME.html" -Encoding UTF8
```

## Voorbeeld

Hieronder zie je het verschil wanneer `Format-Table -AutoSize` op het volumeoverzicht wordt toegepast in de console.

```text output
DriveLetter FileSystemLabel HealthStatus GrootteGB VrijGB
=========== =============== ============ ========= ======
C           Windows         Healthy          476.3  142.8
D           Data            Healthy          931.5  618.2
```

Dezelfde gegevens worden door `ConvertTo-Html` omgezet in een strakke HTML-tabel die in elke browser (zoals Edge) direct geopend en geprint kan worden.

## Veelvoorkomende fouten

- **`Format-Table` vóór `Export-Csv` of `ConvertTo-Html` plaatsen**: `Format-Table` zet gewone objecten om in interne opmaakobjecten (`Microsoft.PowerShell.Commands.Internal.Format.*`). Als je die doorstuurt naar `Export-Csv` of `ConvertTo-Html`, krijg je onbruikbare kolommen zoals `ClassId2e4f51ef21dd47e99d3c952918aff9cd`. Gebruik `Select-Object` in de pijplijn en `Format-Table` uitsluitend als allerlaatste stap.
- **`Out-GridView` werkt niet op Server Core of remote SSH-sessies**: `Out-GridView` vereist een grafische Windows-desktop (WPF). Op headless systemen gebruik je `Format-Table` of exporteer je naar CSV/HTML.
- **`-AutoSize` vertraagt grote datasets**: omdat PowerShell eerst alle objecten moet verzamelen om de maximale kolombreedte te berekenen, kan `Format-Table -AutoSize` bij duizenden rijen even wachten voordat er iets verschijnt.
- **Verkeerde tekencodering bij HTML-rapporten**: geef bij `Set-Content` altijd `-Encoding UTF8` mee zodat speciale tekens zoals `é` of `ë` correct in de browser worden weergegeven.

## Controle achteraf

Open het gegenereerde HTML-rapport direct in de standaardbrowser om de opmaak en gegevens te controleren.

```powershell safe
# Gegenereerd HTML-rapport openen in de standaardbrowser
Start-Process -FilePath "C:\Temp\Schijfrapport-$env:COMPUTERNAME.html"
```
