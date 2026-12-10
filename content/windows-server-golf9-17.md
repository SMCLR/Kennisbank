---
id: wsrv-troubleshoot-netlogon-debug-logging
title: Netlogon debug logging (nltest /dbflag) inschakelen voor aanmeld- en subnetfouten
category: windows-server
subcategory: Troubleshooting
description: Schakel Netlogon debug logging in met nltest om ontbrekende AD-subnetten, aanmeldfouten en secure-channelproblemen nauwkeurig te analyseren.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Active Directory, Netlogon, nltest, PowerShell]
tags: [netlogon, nltest, dbflag, netlogon.log, no_client_site, aanmeldfouten, active directory, troubleshooting, subnet, secure channel]
wp: [P2-K1-W2, P2-K2-W2]
related: [ad-secure-channel-diagnose, wsrv-troubleshoot-kerberos-event-logging, wsrv-troubleshoot-ad-replication-8453-8606, ad-replicatie-repadmin-dcdiag]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer gebruikers traag aanmelden, willekeurig foutmeldingen krijgen over het domeinvertrouwen of clients verkeerde domeincontrollers benaderen, geven de standaard Windows Event Logs vaak te weinig detail. De Netlogon-service verwerkt NTLM-authenticatie, DC-locatorverzoeken en het beveiligde kanaal (secure channel) tussen lidservers, werkstations en domeincontrollers. Door tijdelijk Netlogon debug logging in te schakelen met `nltest /dbflag`, schrijft Windows uitgebreide diagnostische regels naar `%SystemRoot%\debug\netlogon.log`.

Deze methode is onmisbaar op zowel domeincontrollers als lidservers. Op een domeincontroller zie je direct meldingen zoals `NO_CLIENT_SITE` (een IP-adres valt buiten geconfigureerde AD Sites and Services-subnetten) of mislukte NTLM-aanmeldingen met de exacte broncomputer en NTSTATUS-foutcode. Op een lidserver zie je exact welke domeincontroller wordt gevonden, of DNS SRV-records kloppen en waarom een secure channel faalt.

| Commando of instelling | Functie | Invloed op systeem |
| --- | --- | --- |
| `nltest /dbflag:0x2080ffff` | Schakelt uitgebreide Netlogon-logging met tijdstempels direct in | Verhoogt schrijf-I/O naar `netlogon.log` |
| `nltest /dbflag:0x0` | Schakelt Netlogon debug logging direct weer uit | Herstelt standaardgedrag zonder herstart |
| `MaximumLogFileSize` (register) | Stelt maximale grootte van `netlogon.log` in bytes in (standaard 20 MB) | Voorkomt te snel overschrijven op drukke DC's |
| `%SystemRoot%\debug\netlogon.log` | Actuele logbestand; wordt bij volraken verplaatst naar `netlogon.bak` | Alleen-lezen analyse tijdens of na reproductie |

Laat Netlogon debug logging nooit permanent aanstaan op drukke domeincontrollers. Zodra het probleem is gereproduceerd en de benodigde regels zijn vastgelegd, schakel je de vlag direct terug naar `0x0`.

## Stappenplan

Controleer eerst de huidige Netlogon-debugstatus en eventuele bestaande registerinstellingen op de server.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Netlogon\Parameters" `
    -Name DBFlag, MaximumLogFileSize -ErrorAction SilentlyContinue
Get-Item -Path "$env:SystemRoot\debug\netlogon.log" -ErrorAction SilentlyContinue |
    Select-Object FullName, Length, LastWriteTime
```

Verhoog op een drukke domeincontroller optioneel eerst de maximale loggrootte naar 100 MB (104857600 bytes) en schakel daarna de debugvlag in. Een herstart van de Netlogon-service is bij `nltest /dbflag` niet nodig.

```powershell change admin
# Optioneel: verhoog maximale bestandsgrootte naar 100 MB
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Netlogon\Parameters" `
    -Name "MaximumLogFileSize" -PropertyType DWord -Value 104857600 -Force | Out-Null

# Schakel uitgebreide Netlogon-logging met tijdstempels in
nltest /dbflag:0x2080ffff
```

Reproduceer nu het aanmeld- of authenticatieprobleem (bijvoorbeeld aanmelden vanaf het getroffen werkstation of een mislukte service-authenticatie). Filter daarna direct op veelvoorkomende foutpatronen in het logbestand.

```powershell safe
$logPad = "$env:SystemRoot\debug\netlogon.log"

# Zoek ontbrekende AD-subnetten (clients zonder site)
Select-String -Path $logPad -Pattern "NO_CLIENT_SITE" | Select-Object -Last 20

# Zoek mislukte aanmeldingen en NTSTATUS-codes
Select-String -Path $logPad -Pattern "0xc000006a|0xc0000064|0xc0000234|ACCESS_DENIED|ERROR" |
    Select-Object -Last 25
```

Schakel de debug logging na het verzamelen van het bewijs direct weer uit en kopieer indien nodig het logbestand naar een aparte analysemap.

```powershell change admin
Copy-Item -Path "$env:SystemRoot\debug\netlogon.log" -Destination "C:\Temp\netlogon-analyse.log" -Force
nltest /dbflag:0x0
```

## Voorbeeld

Onderstaande uitvoer op domeincontroller `SRV-DC01.contoso.local` toont eerst een client uit een niet-gedefinieerd subnet (`NO_CLIENT_SITE`) en vervolgens een NTLM-aanmeldfout met status `0xC000006A` (onjuist wachtwoord) vanaf lidserver `SRV-APP02`.

```text output
12/09 14:12:03 [SITE] [2844] CONTOSO: NO_CLIENT_SITE: WKS-FIN04 10.20.45.88
12/09 14:12:18 [LOGON] [2844] CONTOSO: SamLogon: Transitive Network logon of CONTOSO\svc_rapportage from SRV-APP02 (via SRV-APP02) Entered
12/09 14:12:18 [LOGON] [2844] CONTOSO: SamLogon: Transitive Network logon of CONTOSO\svc_rapportage from SRV-APP02 (via SRV-APP02) Returns 0xC000006A
12/09 14:12:44 [MISC] [2844] NlSetDebugFlag: DBFlag set to 0x0
```

## Veelvoorkomende fouten

- **Logbestand wordt te snel overschreven op drukke DC's:** Bij de standaardlimiet van 20 MB kan `netlogon.log` binnen enkele minuten roteren naar `netlogon.bak`. Stel `MaximumLogFileSize` vooraf in op 100 MB en herstart indien nodig de Netlogon-service buiten kantooruren zodat de nieuwe limiet actief wordt.
- **Vergeten debug logging uit te schakelen:** Wanneer `DBFlag` op `0x2080ffff` blijft staan, blijft de server onnodig veel naar schijf schrijven. Zet altijd een herinnering of controleer met `nltest /dbflag:0x0` direct na de test.
- **Alleen op één domeincontroller zoeken:** Een client kan zich bij een andere DC aanmelden dan verwacht. Controleer met `nltest /dsgetdc:contoso.local` op de client welke DC is gebruikt, of activeer logging tijdelijk op alle DC's in dezelfde AD-site.
- **Verkeerde interpretatie van NTSTATUS-codes:** `0xC000006A` betekent een foutief wachtwoord, `0xC0000064` een niet-bestaand account en `0xC0000234` een vergrendeld account (lockout). Koppel de gevonden broncomputer direct aan geplande taken, services of opgeslagen referenties.

## Controle achteraf

Verifieer dat de debugvlag weer op `0` staat en controleer de status van het beveiligde kanaal op de server.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Netlogon\Parameters" -Name DBFlag
nltest /sc_verify:contoso.local
```

In de uitvoer moet `DBFlag` de waarde `0` hebben en moet `nltest /sc_verify` eindigen met `Status = 0 0x0 NERR_Success`.
---
id: wsrv-troubleshoot-kerberos-event-logging
title: Uitgebreide Kerberos-logging inschakelen en KDC-foutcodes oplossen
category: windows-server
subcategory: Troubleshooting
description: Activeer uitgebreide Kerberos-gebeurtenislogging en los veelvoorkomende KDC-fouten zoals KDC_ERR_PREAUTH_FAILED en KDC_ERR_S_PRINCIPAL_UNKNOWN gericht op.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Kerberos, Active Directory, PowerShell, setspn, klist]
tags: [kerberos, kdc, preauth_failed, s_principal_unknown, spn, event log, klist, setspn, authenticatie, troubleshooting]
wp: [P2-K1-W2, P2-K2-W2]
related: [kerberos-ntlm-authenticatie-klist, wsrv-troubleshoot-netlogon-debug-logging, ad-secure-channel-diagnose, wsrv-troubleshoot-ad-replication-8453-8606]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kerberos is het standaard authenticatieprotocol binnen Active Directory, maar bij fouten valt een applicatie vaak stilzwijgend terug op NTLM of toont slechts een algemene melding zoals `Access Denied`. Standaard logt Windows alleen kritieke Kerberos-fouten. Door uitgebreide Kerberos-eventlogging in te schakelen via het register legt de bron `Microsoft-Windows-Security-Kerberos` elke Kerberos-fout inclusief KDC-foutcode, gevraagde SPN (Service Principal Name) en betrokken client vast in het `System`-logboek.

In combinatie met de Security-auditgebeurtenissen op domeincontrollers (Event ID `4768` voor TGT-aanvragen, `4769` voor servicetickets en `4771` voor mislukte pre-authenticatie) lokaliseer je snel of de oorzaak ligt bij een fout wachtwoord, een dubbele of ontbrekende SPN, of tijdsverschil (clock skew) tussen client en KDC.

| KDC-foutcode (Hex) | Naam | Meest voorkomende oorzaak | Eerste controle |
| --- | --- | --- | --- |
| `0x18` | `KDC_ERR_PREAUTH_FAILED` | Onjuist wachtwoord of verouderd wachtwoord in service/taak | Controleer Event ID `4771` op DC en bronsysteem |
| `0x7` | `KDC_ERR_S_PRINCIPAL_UNKNOWN` | Ontbrekende of verkeerd geregistreerde SPN op doelaccount | Controleer SPN met `setspn -Q <SPN>` |
| `0x6` | `KDC_ERR_C_PRINCIPAL_UNKNOWN` | Gebruikers- of computeraccount bestaat niet of is hernoemd | Controleer UPN/SamAccountName in AD |
| `0x25` | `KRB_AP_ERR_SKEW` | Tijdsverschil groter dan 5 minuten tussen client en DC | Controleer tijd met `w32tm /query /status` |
| `0x12` | `KDC_ERR_CLIENT_REVOKED` | Account is uitgeschakeld, verlopen of vergrendeld | Controleer `Get-ADUser -Properties LockedOut,Enabled` |

Schakel uitgebreide Kerberos-logging tijdelijk in op de client- of applicatieserver waar de fout optreedt, reproduceer het probleem en zet de registerwaarde daarna weer op `0`.

## Stappenplan

Controleer eerst of Kerberos-logging al actief is en bekijk de huidige Kerberos-tickets en tijdsynchronisatie op de server.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters" `
    -Name LogLevel -ErrorAction SilentlyContinue
klist
w32tm /query /status
```

Schakel uitgebreide Kerberos-eventlogging in door de DWORD-waarde `LogLevel` op `1` te zetten. Deze instelling werkt direct zonder herstart van de server.

```powershell change admin
$regPad = "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters"
New-ItemProperty -Path $regPad -Name "LogLevel" -PropertyType DWord -Value 1 -Force | Out-Null
```

Reproduceer nu de mislukte authenticatie (bijvoorbeeld het openen van een webapplicatie, SQL-koppeling of SMB-share). Lees vervolgens de Kerberos-gebeurtenissen uit het `System`-logboek en controleer op dubbele SPN's in het domein.

```powershell safe
# Lees recente Kerberos-fouten op de lokale server
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'Microsoft-Windows-Security-Kerberos'
    StartTime    = (Get-Date).AddMinutes(-15)
} -MaxEvents 20 | Format-List TimeCreated, Id, Message

# Controleer op dubbele SPN's in het gehele forest en zoek een specifieke SPN
setspn -X
setspn -Q HTTP/intranet.contoso.local
```

Controleer bij `KDC_ERR_PREAUTH_FAILED` op de domeincontroller het Security-logboek voor Event ID `4771` om het bron-IP te achterhalen. Schakel na afloop de uitgebreide logging weer uit.

```powershell change admin
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters" `
    -Name "LogLevel" -Value 0
```

## Voorbeeld

Onderstaande uitvoer op applicatieserver `SRV-APP01.contoso.local` laat zien hoe een `KDC_ERR_S_PRINCIPAL_UNKNOWN`-fout zichtbaar wordt in het System-logboek en hoe `setspn -Q` bevestigt dat de SPN ontbreekt.

```text output
TimeCreated : 9-12-2026 14:35:12
Id          : 3
Message     : A Kerberos error message was received:
              on logon session
              Client Time:
              Server Time: 13:35:12.0000 12/9/2026 Z
              Error Code: 0x7  KDC_ERR_S_PRINCIPAL_UNKNOWN
              Extended Error:
              Client Realm:
              Client Name:
              Server Realm: CONTOSO.LOCAL
              Server Name: HTTP/intranet.contoso.local
              Target Name: HTTP/intranet.contoso.local@CONTOSO.LOCAL

PS C:\> setspn -Q HTTP/intranet.contoso.local
Checking domain DC=contoso,DC=local
No such SPN found.
```

## Veelvoorkomende fouten

- **Dubbele SPN op zowel computer- als serviceaccount:** Wanneer een SPN op twee AD-objecten staat, weigert de KDC een serviceticket uit te geven (vaak Event ID `11` op de DC). Verwijder de overbodige registratie met `setspn -D`.
- **Verouderde tickets in de cache na SPN-wijziging:** Na het toevoegen of corrigeren van een SPN houdt een client soms nog een negatieve of oude cache vast. Leeg de ticketcache met `klist purge` of voor het computersysteem met `klist -li 0x3e7 purge`.
- **DNS CNAME-record gebruikt zonder SPN op het juiste doel:** Oudere of aangepaste clients vragen soms een ticket aan op de CNAME-alias in plaats van de A-recordnaam. Controleer in de foutmelding exact welke `Server Name` de client aanvraagt.
- **Uitgebreide logging vergeten uit te zetten:** Op een drukke server kan `LogLevel = 1` het System-logboek snel vullen met informatieve Kerberos-meldingen waardoor oudere fouten worden overschreven.

## Controle achteraf

Verifieer dat `LogLevel` weer op `0` staat en test na het aanpassen van een SPN of wachtwoord of een nieuw Kerberos-serviceticket wordt opgehaald.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters" -Name LogLevel
klist get HTTP/intranet.contoso.local
```

In de uitvoer moet `LogLevel` gelijk zijn aan `0` en moet `klist get` bevestigen dat een ticket voor de betreffende SPN zonder fouten in de cache is geplaatst.
---
id: wsrv-troubleshoot-gpo-gpsvc-debug-log
title: Group Policy Service (gpsvc) debug logging analyseren bij vertraagd aanmelden
category: windows-server
subcategory: Troubleshooting
description: Schakel gpsvc debug logging in en combineer dit met het GroupPolicy Operational-logboek om trage aanmeldingen en niet-toegepaste GPO's te verklaren.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Group Policy, PowerShell, Event Viewer, Register]
tags: [gpo, gpsvc, group policy, debug log, aanmelden traag, operational log, gpupdate, gpresult, troubleshooting, cse]
wp: [P2-K1-W2, P2-K2-W2]
related: [gpo-troubleshooting-loopback-wmi-filters, wsrv-troubleshoot-netlogon-debug-logging, windows-server-diagnosepad-server-traag, wsrv-troubleshoot-ad-replication-8453-8606]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een server of Remote Desktop Session Host traag opstart, gebruikers lang op het scherm *Applying Group Policy* blijven hangen of een specifieke instelling niet wordt toegepast, geeft `gpresult` alleen het eindresultaat weer. Het laat niet zien op welke exacte stap de Group Policy Client-service (`gpsvc`) blijft wachten of welke Client-Side Extension (CSE) een fout teruggeeft.

Door `gpsvc` debug logging in te schakelen wordt elke stap — van LDAP-query en WMI-filterevaluatie tot het lezen van `gpt.ini` uit `SYSVOL` en het uitvoeren van Group Policy Preferences — met millisecondenauwkeurigheid vastgelegd in `%SystemRoot%\Debug\UserMode\gpsvc.log`. Samen met het standaard logboek `Microsoft-Windows-GroupPolicy/Operational` zie je direct welk beleid of netwerkpad de vertraging veroorzaakt.

| Diagnostische bron | Locatie | Wat je erin ziet |
| --- | --- | --- |
| `gpsvc.log` | `%SystemRoot%\Debug\UserMode\gpsvc.log` | Gedetailleerde processtappen, WMI-tijden, LDAP/SMB-aanroepen en foutcodes |
| GroupPolicy Operational Log | `Microsoft-Windows-GroupPolicy/Operational` | Gestructureerde events voor start (`4000/4001`), CSE-duur (`5016`) en einde (`8000/8001`) |
| `gpresult /h` | Lokaal HTML-rapport | Toegepaste en geweigerde GPO's (WMI, Security Filtering, Loopback) |
| `GPSvcDebugLevel` | `HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Diagnostics` | Registerwaarde `0x30002` (decimaal `196610`) activeert debug logging |

Gebruik deze diagnose bij voorkeur op één representatieve server of RDS-host en schakel de registerwaarde direct na analyse weer uit.

## Stappenplan

Controleer eerst het `Microsoft-Windows-GroupPolicy/Operational`-logboek op trage Client-Side Extensions (Event ID `5016`) en fouten (niveau Error of Warning).

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-GroupPolicy/Operational" -MaxEvents 40 |
    Where-Object { $_.Id -in 4000,4001,5016,7016,7017,8000,8001 } |
    Select-Object TimeCreated, Id, LevelDisplayName, Message |
    Format-Table -AutoSize
```

Als het Operational-logboek niet genoeg detail biedt, maak dan de doelmap `UserMode` aan (indien nog niet aanwezig) en schakel `GPSvcDebugLevel` in via het register. Een herstart is niet nodig; de volgende GPO-verwerking start direct met loggen.

```powershell change admin
$logDir = "$env:SystemRoot\Debug\UserMode"
if (-not (Test-Path -Path $logDir)) {
    New-Item -Path $logDir -ItemType Directory -Force | Out-Null
}

$diagPad = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Diagnostics"
if (-not (Test-Path -Path $diagPad)) {
    New-Item -Path $diagPad -Force | Out-Null
}
New-ItemProperty -Path $diagPad -Name "GPSvcDebugLevel" -PropertyType DWord -Value 0x30002 -Force | Out-Null
```

Forceer nu een GPO-verversing of laat een testgebruiker aanmelden om het probleem te reproduceren. Analyseer vervolgens `gpsvc.log` op fouten, time-outs en tijdstempels met grote sprongen.

```powershell safe
gpupdate /force

$gpsvcLog = "$env:SystemRoot\Debug\UserMode\gpsvc.log"
Select-String -Path $gpsvcLog -Pattern "Error|Failed|timeout|WMI|SYSVOL|elapsed" |
    Select-Object -Last 30
```

Schakel na de analyse `GPSvcDebugLevel` weer uit door de registerwaarde te verwijderen en genereer ter documentatie een `gpresult`-rapport.

```powershell change admin
Remove-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Diagnostics" `
    -Name "GPSvcDebugLevel" -ErrorAction SilentlyContinue
gpresult /h "C:\Temp\gpresult-analyse.html" /f
```

## Voorbeeld

Onderstaande fragmenten uit `gpsvc.log` op server `SRV-RDS01.contoso.local` tonen een duidelijke vertraging van ruim 24 seconden tijdens het verwerken van Drive Maps door een onbereikbare netwerkshare.

```text output
GPSVC(5c4.12a0) 14:42:01:114 ProcessGPOs(Machine): Processing extension Group Policy Drive Maps
GPSVC(5c4.12a0) 14:42:01:122 ReadGPOList: ++
GPSVC(5c4.12a0) 14:42:25:604 ProcessGPOList: Extension Group Policy Drive Maps returned 0x35.
GPSVC(5c4.12a0) 14:42:25:605 ProcessGPOs(Machine): Extension Group Policy Drive Maps ProcessGroupPolicy failed, status 0x35.
```

De foutcode `0x35` (`ERROR_BAD_NETPATH`) wijst direct op een niet-bereikbaar UNC-pad in de Drive Maps-GPO, waardoor elke aanmelding ruim 24 seconden vertraging oploopt.

## Veelvoorkomende fouten

- **Map `%SystemRoot%\Debug\UserMode` ontbreekt:** Zonder deze map maakt `gpsvc` geen logbestand aan, ook al staat `GPSvcDebugLevel` correct in het register. Maak de map altijd expliciet aan.
- **Alleen op foutcodes letten en tijdstempels negeren:** Sommige vertragingen (zoals zware WMI-queries op `Win32_Product` of langzame logonscripts) eindigen met status `0x0` (succes), maar kosten tientallen seconden. Vergelijk altijd opeenvolgende tijdstempels in `gpsvc.log`.
- **Vergeten dat Computer- en User-beleid apart verwerken:** Bij problemen met gebruikersinstellingen moet een gebruiker daadwerkelijk aanmelden of `gpupdate /target:user /force` draaien in diens sessie.
- **Onvolledige SYSVOL-toegang na security hardening:** Sinds de MS16-072-beveiligingswijziging moet de groep `Authenticated Users` of `Domain Computers` minimaal leesrechten hebben op elke GPO; anders faalt verwerking met toegangsfouten in `gpsvc.log`.

## Controle achteraf

Controleer of de debugsleutel is verwijderd en of de meest recente GPO-verwerking foutloos en vlot is afgerond in het Operational-logboek.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Diagnostics" `
    -Name "GPSvcDebugLevel" -ErrorAction SilentlyContinue

Get-WinEvent -LogName "Microsoft-Windows-GroupPolicy/Operational" -MaxEvents 10 |
    Where-Object { $_.Id -in 8000, 8001, 5016 } |
    Select-Object TimeCreated, Id, Message
```

`GPSvcDebugLevel` mag geen waarde meer teruggeven en Event ID `8000` (computer) en `8001` (gebruiker) moeten melden dat de beleidsverwerking binnen enkele seconden is geslaagd.
---
id: wsrv-troubleshoot-sfc-dism-component-store
title: Corrupte systeembestanden en Component Store herstellen met SFC en DISM
category: windows-server
subcategory: Troubleshooting
description: Controleer en herstel beschadigde Windows-systeembestanden en de WinSxS Component Store op Windows Server en Windows 10/11 met DISM en System File Checker.
kind: troubleshooting
platform: Windows Server 2022/2025, Windows 10/11
difficulty: beginner
tech: [Windows Server, DISM, SFC, WinSxS, PowerShell]
tags: [sfc, dism, winsxs, component store, systeembestanden, restorehealth, scannow, cbs.log, troubleshooting, herstel]
wp: [P2-K1-W2, P2-K2-W2]
related: [wsrv-troubleshoot-windows-update-reset-catroot, wsrv-troubleshoot-boot-bcdedit-winre, service-start-niet-diagnosepad, schijf-vol-windows-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een onverwachte stroomuitval, schijfproblemen of mislukte cumulatieve updates kunnen kritieke Windows-systeembestanden of de onderliggende Component Store (`C:\Windows\WinSxS`) beschadigd raken. Dit uit zich vaak in mislukkende Windows Updates, services die niet meer starten of onverklaarbare foutcodes bij het installeren van serverrollen en -functies.

De juiste herstelvolgorde is cruciaal: controleer en herstel **eerst** de Component Store met `DISM` en voer **daarna** System File Checker (`sfc /scannow`) uit. `sfc` gebruikt namelijk de Component Store als vertrouwde bron om beschadigde systeembestanden te vervangen. Als `WinSxS` zelf corrupt is, kan `sfc` geen herstel uitvoeren voordat `DISM /RestoreHealth` is geslaagd.

| Commando | Functie | Netwerk/bron nodig | Typische duur |
| --- | --- | --- | --- |
| `DISM /Online /Cleanup-Image /CheckHealth` | Snelle controle op reeds geregistreerde corruptievlaggen | Nee | Enkele seconden |
| `DISM /Online /Cleanup-Image /ScanHealth` | Diepe scan van de gehele Component Store | Nee | 5 tot 15 minuten |
| `DISM /Online /Cleanup-Image /RestoreHealth` | Herstelt corrupte bestanden in `WinSxS` | Ja (Windows Update of eigen WIM-bron) | 5 tot 20 minuten |
| `sfc /scannow` | Scant en herstelt beveiligde OS-systeembestanden vanuit `WinSxS` | Nee (gebruikt lokale `WinSxS`) | 5 tot 15 minuten |
| `DISM /Online /Cleanup-Image /AnalyzeComponentStore` | Rapporteert omvang van `WinSxS` en of opschoning nodig is | Nee | 1 tot 3 minuten |

Op Windows Servers zonder directe internettoegang of met een WSUS-beleid dat downloads blokkeert, lever je de juiste `install.wim` van dezelfde Windows Server-versie en -editie aan als offline herstelbron.

## Stappenplan

Voer eerst een snelle, alleen-lezen statuscontrole uit op de Component Store om te zien of Windows al corruptie heeft gemarkeerd.

```cmd safe
DISM /Online /Cleanup-Image /CheckHealth
DISM /Online /Cleanup-Image /AnalyzeComponentStore
```

Voer bij een melding van corruptie (of wanneer updates/rollen falen) eerst een diepe scan en herstel van de Component Store uit. Gebruik op een server zonder directe Windows Update-toegang een gekoppelde ISO (bijvoorbeeld schijf `D:`) en bepaal eerst de juiste image-index.

```cmd admin
REM Online herstel via Windows Update
DISM /Online /Cleanup-Image /ScanHealth
DISM /Online /Cleanup-Image /RestoreHealth
```

Als `RestoreHealth` fout `0x800f081f` (*The source files could not be found*) geeft, koppel dan de Windows Server ISO en geef de juiste `install.wim`-index op.

```cmd admin
REM Controleer welke index overeenkomt met de geinstalleerde editie (bijv. Standard Desktop Experience)
DISM /Get-WimInfo /WimFile:D:\sources\install.wim

REM Herstel offline vanuit index 2 zonder Windows Update te benaderen
DISM /Online /Cleanup-Image /RestoreHealth /Source:WIM:D:\sources\install.wim:2 /LimitAccess
```

Start zodra DISM zonder fouten is voltooid System File Checker om de actieve systeembestanden te controleren en te repareren.

```cmd admin
sfc /scannow
```

Wil je alleen controleren zonder iets te herstellen, gebruik dan `sfc /verifyonly`:

```cmd safe admin
sfc /verifyonly
```

De DISM-stappen hebben ook een PowerShell-variant:

```powershell change admin
Repair-WindowsImage -Online -ScanHealth
Repair-WindowsImage -Online -RestoreHealth
```

Dezelfde volgorde (eerst DISM, dan `sfc`) geldt op Windows 10/11-werkplekken; gebruik daar bij een offline bron de `install.wim` van dezelfde Windows-versie en editie.

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` laat een geslaagde DISM-herstelactie gevolgd door `sfc /scannow` zien.

```text output
C:\> DISM /Online /Cleanup-Image /RestoreHealth

Deployment Image Servicing and Management tool
Version: 10.0.20348.2849
Image Version: 10.0.20348.2849

[==========================100.0%==========================] The restore operation completed successfully.
The operation completed successfully.

C:\> sfc /scannow

Beginning system scan.  This process will take some time.
Beginning verification phase of system scan.
Verification 100% complete.

Windows Resource Protection found corrupt files and successfully repaired them.
For online repairs, details are included in the CBS log file located at
windir\Logs\CBS\CBS.log.
```

## Veelvoorkomende fouten

- **Fout `0x800f081f` bij `DISM /RestoreHealth`:** Op servers die via WSUS worden bijgewerkt, blokkeert Windows standaard het ophalen van herstelbestanden via Windows Update. Gebruik een gekoppelde ISO met `/Source:WIM:<pad>:index /LimitAccess` van exact dezelfde build/editie.
- **Verkeerde WIM-index gekozen:** Een Windows Server ISO bevat meestal 4 indexen (Standard Core, Standard Desktop, Datacenter Core, Datacenter Desktop). Controleer altijd eerst met `DISM /Get-WimInfo` welke index overeenkomt met de server.
- **`sfc /scannow` meldt dat sommige bestanden niet hersteld kunnen worden:** Controleer `C:\Windows\Logs\CBS\CBS.log` op `[SR]`-regels. Vaak lost een herstart gevolgd door een tweede run van `DISM /RestoreHealth` en `sfc /scannow` een vergrendeld bestand alsnog op.
- **"There is a system repair pending which requires reboot to complete."** Herstart de server of pc en voer `sfc /scannow` daarna opnieuw uit.
- **`sfc` of DISM halverwege afbreken:** Sluit het venster niet en schakel de machine niet uit tijdens een herstel; dat kan de Component Store verder beschadigen.
- **Te weinig vrije schijfruimte op `C:`:** DISM heeft tijdelijke werkruimte nodig voor het uitpakken en vergelijken van componenten. Zorg voor minimaal enkele gigabytes vrije ruimte voordat je het herstel start.

## Controle achteraf

Controleer de herstelregels in `CBS.log` en verifieer met `CheckHealth` dat de Component Store weer als gezond wordt gerapporteerd.

```powershell safe
Select-String -Path "$env:SystemRoot\Logs\CBS\CBS.log" -SimpleMatch "[SR]" |
    Select-Object -Last 20
DISM /Online /Cleanup-Image /CheckHealth
```

DISM logt zelf in `C:\Windows\Logs\DISM\dism.log`. Voer tot slot `sfc /verifyonly` opnieuw uit; die hoort te melden dat er geen integriteitsschendingen zijn gevonden. `DISM /CheckHealth` moet eindigen met `No component store corruption detected.` en in `CBS.log` mogen na de laatste run geen meldingen zoals `Cannot repair member file` meer voorkomen.
---
id: wsrv-troubleshoot-pktmon-netwerk-capture
title: Netwerkverkeer vastleggen en analyseren op Windows Server met pktmon
category: windows-server
subcategory: Troubleshooting
description: Leg netwerkpakketten en pakketverlies op Windows Server vast zonder externe software met het ingebouwde Packet Monitor (pktmon) en exporteer naar pcapng.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, pktmon, Netwerk, PowerShell, TCP/IP]
tags: [pktmon, packet monitor, netwerk capture, pcapng, etl, pakketverlies, troubleshooting, wireshark, firewall, tcp]
wp: [P2-K1-W2, P2-K2-W2]
related: [wsrv-troubleshoot-netsh-trace-etl-conversie, windows-server-diagnosepad-server-traag, wsrv-troubleshoot-ad-replication-8453-8606, wsrv-troubleshoot-kerberos-event-logging]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op productieservers is het installeren van externe capture-tools zoals Wireshark of Npcap vaak ongewenst of niet toegestaan vanwege beveiligingsbeleid en driverimpact. Windows Server 2022 en 2025 bevatten standaard het ingebouwde hulpprogramma `pktmon` (Packet Monitor). Hiermee leg je gericht netwerkverkeer vast op meerdere lagen van de Windows-netwerkstack — inclusief virtuele Hyper-V-switches en Windows Filtering Platform (Firewall) — én zie je direct waar pakketten eventueel worden gedropt.

Een groot voordeel van `pktmon` ten opzichte van oudere methoden is dat je direct filters op IP-adres, poort of protocol kunt instellen en het vastgelegde `.etl`-bestand zonder extra hulpmiddelen kunt omzetten naar leesbare tekst (`etl2txt`) of naar het universele `.pcapng`-formaat (`etl2pcap`) om het later op een beheerwerkstation in Wireshark te openen.

| Commando | Functie | Toepassing |
| --- | --- | --- |
| `pktmon filter add <naam> -i <ip> -p <poort>` | Voegt capture-filter toe op IP en/of poort | Beperkt bestandsgrootte en ruis op drukke servers |
| `pktmon start --capture --pkt-size 0 --file-name <pad>` | Start volledige pakketcapture naar ETL-bestand | Legt volledige payloads vast (0 = volledige pakketgrootte) |
| `pktmon start --capture --drop-only` | Legt uitsluitend gedropte pakketten vast | Snel opsporen van firewall- of vSwitch-drops |
| `pktmon stop` | Stopt de actieve capture en sluit het bestand | Altijd uitvoeren direct na reproductie |
| `pktmon etl2pcap <bron.etl> --out <doel.pcapng>` | Converteert ETL naar Wireshark-compatibel bestand | Diepgaande analyse op beheerwerkstation |

Stel altijd eerst een filter in voordat je `pktmon start` uitvoert op een productieserver, zodat het capture-bestand overzichtelijk blijft en de schijf niet volloopt.

## Stappenplan

Controleer eerst of er nog actieve captures of oude filters bestaan en bekijk de beschikbare netwerkcomponenten op de server.

```cmd safe
pktmon status
pktmon filter list
pktmon list
```

Maak een gerichte filterset aan (bijvoorbeeld voor SMB op poort 445 of verkeer naar een specifieke applicatieserver) en start de capture met een maximale bestandsgrootte van 256 MB.

```cmd admin
pktmon filter remove
pktmon filter add SMB445 -i 10.10.20.15 -p 445 -t TCP
pktmon filter list

pktmon start --capture --pkt-size 0 --file-name C:\Temp\smb-capture.etl --file-size 256
```

Reproduceer het netwerkprobleem (bijvoorbeeld een mislukte share-verbinding of time-out) en stop de capture direct daarna. Converteer het resultaat naar tekst en naar `.pcapng`.

```cmd admin
pktmon stop
pktmon etl2txt C:\Temp\smb-capture.etl --out C:\Temp\smb-capture.txt
pktmon etl2pcap C:\Temp\smb-capture.etl --out C:\Temp\smb-capture.pcapng
pktmon filter remove
```

Bekijk op de server zelf alvast de eerste regels of filter op `Drop` in het geëxporteerde tekstbestand.

```powershell safe
Select-String -Path "C:\Temp\smb-capture.txt" -Pattern "Drop|RST|445" | Select-Object -First 25
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont het instellen van een filter, het stoppen van de capture en een fragment van de conversie naar `.pcapng`.

```text output
C:\> pktmon filter list
Packet filters:

    # Name   Protocol IP Address  Port
    - ----   -------- ----------  ----
    1 SMB445 TCP      10.10.20.15 445

C:\> pktmon stop
Stopped packet capture.
Log file: C:\Temp\smb-capture.etl

C:\> pktmon etl2pcap C:\Temp\smb-capture.etl --out C:\Temp\smb-capture.pcapng
Processing...

Packets total:     418
Packet drop count: 12
Packets formatted: 418
Formatted file:    C:\Temp\smb-capture.pcapng
```

## Veelvoorkomende fouten

- **Standaard afgekapt op 128 bytes:** Zonder `--pkt-size 0` legt `pktmon` standaard alleen de eerste 128 bytes van elk pakket vast, waardoor hogere applicatielagen (zoals SMB- of TLS-details) ontbreken. Geef altijd `--pkt-size 0` mee wanneer volledige pakketten nodig zijn.
- **Oude filters blijven actief:** Filters blijven bewaard tussen captures door. Voer voor en na elke meting `pktmon filter remove` uit zodat oude regels geen onverwachte resultaten geven.
- **Dubbele pakketten in de uitvoer:** Omdat `pktmon` op meerdere lagen van de netwerkstack (NIC, vSwitch, TCP/IP) tegelijk kan loggen, verschijnt hetzelfde pakket soms meerdere keren. Gebruik `--comp nics` om alleen op de netwerkadapters te meten, of filter in Wireshark op component-ID.
- **Geen administratorrechten:** `pktmon` vereist een elevated Command Prompt of PowerShell-sessie; zonder verhoogde rechten faalt het starten van de capture direct.

## Controle achteraf

Controleer dat er geen capture meer draait en dat alle tijdelijke filters zijn verwijderd.

```cmd safe
pktmon status
pktmon filter list
```

De status moet aangeven `Packet Monitor is not running.` en `pktmon filter list` moet melden dat er geen filters meer zijn geconfigureerd. Verwijder na overdracht van het `.pcapng`-bestand de tijdelijke capture-bestanden uit `C:\Temp`.
---
id: wsrv-troubleshoot-netsh-trace-etl-conversie
title: Netwerkproblemen vastleggen met netsh trace en ETL-bestanden omzetten
category: windows-server
subcategory: Troubleshooting
description: Verzamel pakketcaptures en Windows-netwerkgebeurtenissen met netsh trace en converteer de ETL-uitvoer voor gestructureerde foutanalyse.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, netsh, ETW, Netwerk, PowerShell]
tags: [netsh trace, etl, netwerk capture, scenario, etl2pcapng, cab, tcpip, troubleshooting, dns, firewall]
wp: [P2-K1-W2, P2-K2-W2]
related: [wsrv-troubleshoot-pktmon-netwerk-capture, wsrv-troubleshoot-ad-replication-8453-8606, wsrv-troubleshoot-kerberos-event-logging, windows-server-diagnosepad-server-traag]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Naast pure pakketcaptures is het bij complexe netwerkstoringen vaak nodig om gelijktijdig Windows-netwerkgebeurtenissen (zoals DNS-client, Winsock, NDIS, SMB-client of Windows Firewall) vast te leggen. Met het ingebouwde `netsh trace` verzamel je zowel ruwe netwerkpakketten (`capture=yes`) als gekoppelde ETW-gebeurtenissen (Event Tracing for Windows) in één `.etl`-bestand, aangevuld met een `.cab`-archief met actuele IP-, route- en netwerkadaptergegevens.

Waar `pktmon` uitblinkt in lichte pakketcaptures en drop-analyse, biedt `netsh trace` vooraf gedefinieerde scenario's zoals `NetConnection`, `InternetClient`, `FileSharing` en `DirectAccess`. Daarnaast ondersteunt `netsh trace` de optie `persistent=yes`, waarmee een capture zelfs tijdens het opstarten van Windows Server blijft doorlopen om problemen direct bij de boot vast te leggen.

| Parameter of subcommando | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `netsh trace show scenarios` | Toont alle beschikbare diagnostische scenario's | Vooraf kiezen van het juiste ETW-providerpakket |
| `capture=yes` | Voegt volledige pakketcapture toe aan de ETW-trace | Wanneer je zowel pakketten als OS-events nodig hebt |
| `filemode=circular maxsize=250` | Beperkt het ETL-bestand tot een ringbuffer van 250 MB | Bij sporadische fouten die minutenlang kunnen duren |
| `persistent=yes` | Laat de trace doorlopen over een herstart heen | Bij netwerk- of AD-problemen tijdens het opstarten |
| `netsh trace convert` | Zet `.etl` om naar leesbare tekst (`.txt`) | Snelle inspectie zonder extra analyse-software |

Voor diepgaande pakketanalyse in Wireshark op een beheerwerkstation converteer je het `.etl`-bestand met het officiële Microsoft-hulpprogramma `etl2pcapng` naar `.pcapng`.

## Stappenplan

Controleer eerst of er al een `netsh trace`-sessie actief is en bekijk de beschikbare scenario's op de server.

```cmd safe
netsh trace show status
netsh trace show scenarios
```

Start een gerichte netwerktrace met pakketcapture, gekoppeld aan een specifiek scenario en IP-filter. Stel altijd `maxsize` en `filemode=circular` in om te voorkomen dat de systeemschijf volloopt.

```cmd admin
netsh trace start scenario=NetConnection capture=yes IPv4.Address=10.10.20.15 tracefile=C:\Temp\nettrace.etl maxsize=250 filemode=circular persistent=no
```

Reproduceer nu het netwerkprobleem (bijvoorbeeld een DNS-resolutiefout, SMB-time-out of verbroken applicatieverbinding) en stop de trace. Het stoppen duurt vaak 15 tot 60 seconden omdat Windows gelijktijdig het diagnostische `.cab`-bestand samenstelt.

```cmd admin
netsh trace stop
```

Converteer het `.etl`-bestand op de server naar tekst voor een eerste controle, of gebruik op je beheerwerkstation `etl2pcapng` om een Wireshark-bestand te genereren.

```cmd safe
netsh trace convert input=C:\Temp\nettrace.etl output=C:\Temp\nettrace.txt dump=TXT
```

Doorzoek het geconverteerde tekstbestand met PowerShell op foutmeldingen of DNS- en TCP-problemen.

```powershell safe
Select-String -Path "C:\Temp\nettrace.txt" -Pattern "Error|Failed|Reset|Timeout|STATUS_" |
    Select-Object -First 25
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP01.contoso.local` toont het starten en stoppen van een `netsh trace`-sessie inclusief de gegenereerde bestanden.

```text output
C:\> netsh trace start scenario=NetConnection capture=yes IPv4.Address=10.10.20.15 tracefile=C:\Temp\nettrace.etl maxsize=250 filemode=circular persistent=no

Trace configuration:
-------------------------------------------------------------------
Status:             Running
Trace File:         C:\Temp\nettrace.etl
Append:             Off
Circular:           On
Max Size:           250 MB
Report:             On

C:\> netsh trace stop
Correlating traces ... done
Merging traces ... done
Generating data collection ... done
The trace file and additional troubleshooting information have been compiled as "C:\Temp\nettrace.cab".
File location = C:\Temp\nettrace.etl
Tracing session was successfully stopped.
```

## Veelvoorkomende fouten

- **Trace gestart met `persistent=yes` maar niet gestopt na herstart:** De trace blijft na het opstarten op de achtergrond draaien en verbruikt CPU en schijf-I/O. Controleer na elke herstart direct met `netsh trace show status` en stop de sessie met `netsh trace stop`.
- **Verwachten dat Wireshark direct `.etl` opent:** Wireshark ondersteunt het Microsoft-eigen `.etl`-formaat niet rechtstreeks. Zet het bestand op een beheerwerkstation om met `etl2pcapng C:\Temp\nettrace.etl C:\Temp\nettrace.pcapng` voordat je het opent.
- **Te kleine `maxsize` zonder filter:** Op een drukke fileserver of DC loopt een ringbuffer van 250 MB zonder `IPv4.Address`-filter binnen enkele seconden vol, waardoor het moment van de fout alweer overschreven is. Gebruik altijd een gerichte filter of vergroot `maxsize` tijdelijk op een aparte dataschijf.
- **Geen `.cab`-rapport nodig op een trage server:** Het samenstellen van `nettrace.cab` kan bij grote servers extra tijd kosten. Gebruik `report=no` bij `netsh trace start` als je alleen het `.etl`-bestand nodig hebt.

## Controle achteraf

Verifieer dat er geen actieve netwerktrace meer draait en controleer de omvang van de aangemaakte bestanden zodat de schijf niet onnodig belast blijft.

```powershell safe
netsh trace show status
Get-ChildItem -Path "C:\Temp\nettrace.*" | Select-Object Name, Length, LastWriteTime
```

`netsh trace show status` moet melden `There is no trace session currently in progress.` Verplaats de tracebestanden na analyse van de productieserver en verwijder ze uit `C:\Temp`.
---
id: wsrv-troubleshoot-memory-leak-poolmon
title: Geheugenlekken (Non-Paged en Paged Pool) opsporen met PerfMon en PoolMon
category: windows-server
subcategory: Troubleshooting
description: Herken kernel-geheugenlekken op Windows Server met Task Manager en PerfMon en herleid de veroorzakende driver met PoolMon en pool-tags.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PerfMon, PoolMon, PowerShell, Kernel]
tags: [geheugenlek, memory leak, non-paged pool, paged pool, poolmon, perfmon, driver, pool tag, ram, troubleshooting]
wp: [P2-K1-W2, P2-K2-W2]
related: [server-prestaties-get-counter-perfmon, windows-server-diagnosepad-server-traag, windows-server-sysinternals-suite-gebruik, service-start-niet-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer het RAM-gebruik op een Windows Server gestaag blijft oplopen tot bijna 100%, maar geen enkel proces in Task Manager of `Get-Process` een abnormaal hoog geheugengebruik laat zien, ligt de oorzaak vrijwel altijd in kernelgeheugen: de **Non-Paged Pool** of **Paged Pool**. Een foutieve netwerk-, storage-, back-up- of antivirusdriver reserveert in dat geval voortdurend geheugenblokken zonder deze weer vrij te geven.

Een groeiende Non-Paged Pool is extra kritiek omdat dit geheugen nooit naar het wisselbestand (`pagefile.sys`) kan worden uitgeschreven; bij uitputting raken netwerkverbindingen, schijf-I/O en uiteindelijk de gehele server onbereikbaar. Met Performance Monitor (`Get-Counter`) stel je eerst vast of het lek in user-mode of kernel-mode zit, waarna je met `poolmon.exe` (onderdeel van de Windows Driver Kit) de 4-tekens **pool-tag** identificeert en deze koppelt aan het verantwoordelijke `.sys`-driverbestand.

| Geheugengebied | Kenmerk | Normaal richtpunt | Oorzaak bij aanhoudende groei |
| --- | --- | --- | --- |
| Process Working Set / Private Bytes | User-mode geheugen per applicatie | Afhankelijk van rol (SQL, IIS, Java) | Applicatielek of te ruime cache-instelling |
| Non-Paged Pool | Kernelgeheugen altijd fysiek in RAM | Meestal enkele honderden MB's (stabiel) | Lek in netwerk-, filter-, storage- of AV-driver |
| Paged Pool | Kernelgeheugen dat naar pagefile kan | Enkele honderden MB's tot enkele GB's | Lek in bestandssysteemfilter, registry of sessies |
| Pool-tag (4 tekens) | Label per driverallocatie in `PoolMon` | Uniek of herleidbaar via `*.sys` | Directe aanwijzing welke driver moet worden bijgewerkt |

Controleer altijd eerst het user-mode procesgeheugen voordat je een kernel-analyse met PoolMon start.

## Stappenplan

Meet eerst met PowerShell en Performance Counters het beschikbare geheugen, de kernel-pools en de grootste user-mode processen. Herhaal de meting na 15 tot 30 minuten om de groeitrend te bevestigen.

```powershell safe
# Controleer beschikbare RAM en kernel-pools
Get-Counter -Counter @(
    "\Memory\Available MBytes",
    "\Memory\Pool Nonpaged Bytes",
    "\Memory\Pool Paged Bytes"
)

# Controleer top 10 processen op Private Memory (user-mode uitsluiten)
Get-Process | Sort-Object PrivateMemorySize64 -Descending |
    Select-Object -First 10 Name, Id,
        @{Name='PrivateMB';Expression={[math]::Round($_.PrivateMemorySize64 / 1MB, 1)}},
        @{Name='WorkingSetMB';Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}} |
    Format-Table -AutoSize
```

Als `Pool Nonpaged Bytes` of `Pool Paged Bytes` continu blijft stijgen (bijvoorbeeld meerdere gigabytes op een server zonder bijpassende werkbelasting), start je `poolmon.exe` (gekopieerd vanuit de Windows Driver Kit naar een beheermap zoals `C:\Tools`) en sla je direct een gesorteerde momentopname op.

```cmd admin
REM Maak een momentopname gesorteerd op aantal bytes (-b) in Non-Paged Pool (-p voor wisselen/filteren)
C:\Tools\poolmon.exe -b -n C:\Temp\poolmon-snap1.txt
```

Wacht 15 tot 30 minuten en maak een tweede momentopname (`poolmon-snap2.txt`), of open `poolmon.exe` interactief en druk op `p` (filter op Nonpaged/Paged) en `b` (sorteer op Bytes) om de grootste stijger te zien. Zoek daarna welke driver in `System32\drivers` de gevonden 4-tekens pool-tag (bijvoorbeeld `NetB` of `FltM`) bevat.

```cmd safe
findstr /m /l /s "NetB" C:\Windows\System32\drivers\*.sys
```

Controleer vervolgens de versie en leverancier van de gevonden driver zodat je een bekende bugfix of driverupdate kunt inplannen.

```powershell safe
Get-Item -Path "C:\Windows\System32\drivers\*.sys" |
    Where-Object { $_.Name -eq "voorbeeld_driver.sys" } |
    Select-Object Name, LastWriteTime,
        @{Name='Product';Expression={$_.VersionInfo.ProductName}},
        @{Name='Version';Expression={$_.VersionInfo.FileVersion}},
        @{Name='Company';Expression={$_.VersionInfo.CompanyName}}
```

## Voorbeeld

Onderstaande momentopname op `SRV-FS01.contoso.local` laat zien dat Non-Paged Pool ruim 6,4 GB in beslag neemt en dat pool-tag `NdFl` veruit de grootste allocatie vormt.

```text output
PS C:\> Get-Counter '\Memory\Pool Nonpaged Bytes','\Memory\Pool Paged Bytes','\Memory\Available MBytes'

Timestamp                 CounterSamples
---------                 --------------
9-12-2026 15:10:04        \\srv-fs01\memory\pool nonpaged bytes : 6884212736
                          \\srv-fs01\memory\pool paged bytes    : 412876800
                          \\srv-fs01\memory\available mbytes    : 1024

Memory: 16777216K Avail:  1048576K  PageFlts:   142   InRam Krnl: 8420K P:403200K
Commit: 14921024K Limit: 19922944K Peak: 15102400K            Pool N:6722864K P:403200K
Tag  Type     Allocs            Frees            Diff      Bytes      Per Alloc

NdFl Nonp    4821904           412011         4409893 6148921344       1394
Irp  Nonp     124810           121902            2908    2910208       1000
File Nonp     389120           381440            7680    2457600        320
```

## Veelvoorkomende fouten

- **Pool-tag niet gevonden in `System32\drivers`:** Sommige filterdrivers (zoals antivirus- of EDR-agents) staan buiten `System32\drivers`, bijvoorbeeld onder `C:\Program Files`. Breid de zoekopdracht uit naar actieve drivers via `driverquery /v` of zoek op het volledige pad uit `Get-CimInstance Win32_SystemDriver`.
- **Verwarring tussen gedeelde Windows-tags (`FMfn`, `Irp `, `File`):** Generieke tags van Windows zelf groeien vaak doordat een third-party filterdriver (zoals een back-up- of AV-minifilter) objecten niet vrijgeeft. Controleer actieve minifilters met `fltmc filters`.
- **Direct een server herstarten zonder meting:** Een herstart maakt het geheugen tijdelijk vrij, maar wist alle bewijsmateriaal. Maak eerst twee `poolmon`-snapshots met tussenpoos zodat je de veroorzakende driver definitief kunt aanwijzen.
- **Geen aandacht voor `Diff` (Allocs minus Frees):** Een driver met veel allocaties maar een stabiele `Diff` lekt niet; een lek herken je aan een `Diff` en `Bytes`-kolom die gedurende langere tijd uitsluitend toenemen.

## Controle achteraf

Na het bijwerken of uitschakelen van de veroorzakende driver en het herstarten van de server monitor je of de kernel-pools stabiel blijven tijdens normale belasting.

```powershell safe
Get-Counter -Counter "\Memory\Pool Nonpaged Bytes","\Memory\Pool Paged Bytes","\Memory\Available MBytes" `
    -SampleInterval 10 -MaxSamples 3
fltmc filters
```

Controleer dat `Pool Nonpaged Bytes` en `Pool Paged Bytes` op een normaal, stabiel niveau blijven en dat de bijgewerkte driver actief is zonder oplopende fouten in het System-logboek.
---
id: wsrv-troubleshoot-boot-bcdedit-winre
title: Opstartproblemen op Windows Server herstellen via WinRE, bcdedit en bootrec
category: windows-server
subcategory: Troubleshooting
description: Herstel beschadigde bootconfiguraties (BCD) en EFI-opstartbestanden op Windows Server via Windows Recovery Environment (WinRE), bcdedit en bcdboot.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, WinRE, bcdedit, bootrec, bcdboot, UEFI]
tags: [boot, opstartproblemen, winre, bcdedit, bootrec, bcdboot, uefi, gpt, mbr, troubleshooting]
wp: [P2-K1-W2, P2-K2-W2]
related: [wsrv-troubleshoot-sfc-dism-component-store, schijf-vol-windows-diagnosepad, service-start-niet-diagnosepad, wsrv-troubleshoot-windows-update-reset-catroot]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows Server niet meer opstart en stopt met meldingen zoals `Boot Configuration Data file is missing` (`0xc000000f`), `INACCESSIBLE_BOOT_DEVICE` of `Operating System not found`, is de opstartconfiguratie (BCD) of de EFI-opstartpartitie vaak beschadigd geraakt na een mislukte update, schijfconversie of VM-herstel. Via Windows Recovery Environment (WinRE) — direct op de server of gestart vanaf een Windows Server ISO — kun je de BCD inspecteren en herbouwen zonder het besturingssysteem opnieuw te installeren.

Daarbij is het essentieel om onderscheid te maken tussen moderne **UEFI/GPT**-servers (de standaard op Hyper-V Gen2 en moderne fysieke servers) en oudere **BIOS/MBR**-servers. Op UEFI-systemen faalt `bootrec /fixboot` regelmatig met `Access is denied`; in dat geval is `bcdboot` richting een tijdelijk gekoppelde EFI System Partition (ESP) de juiste en betrouwbare herstelmethode.

| Hulpprogramma | Doel | Geschikt voor |
| --- | --- | --- |
| `diskpart` (`list volume`) | Toont actuele schijfletters, FAT32 EFI-partitie en Windows-volume in WinRE | BIOS/MBR en UEFI/GPT |
| `bcdedit /enum all` | Toont huidige Boot Manager- en OS Loader-vermeldingen | BIOS/MBR en UEFI/GPT |
| `bcdedit /export <pad>` | Maakt back-up van de huidige BCD-store vóór wijzigingen | BIOS/MBR en UEFI/GPT |
| `bcdboot C:\Windows /s S: /f UEFI` | Schrijft verse UEFI-bootbestanden en nieuwe BCD naar EFI-partitie `S:` | UEFI/GPT (aanbevolen) |
| `bootrec /fixmbr` en `/rebuildbcd` | Herstelt Master Boot Record en zoekt Windows-installaties | Oudere BIOS/MBR-servers |

Maak bij een virtuele server altijd eerst een checkpoint of back-up voordat je partities of bootrecords aanpast.

## Stappenplan

Start de server op in WinRE (via *Troubleshoot > Advanced options > Command Prompt*, of vanaf de Windows Server ISO via *Repair your computer*). Controleer eerst welke schijfletters WinRE heeft toegewezen, want de Windows-partitie is in WinRE niet altijd `C:`.

```cmd safe
diskpart
list disk
list volume
exit
```

Controleer de huidige BCD-configuratie en exporteer vooraf een back-up (vervang `C:` door de daadwerkelijke Windows-schijfletter uit `list volume`).

```cmd safe
bcdedit /enum all
```

```cmd admin
bcdedit /export C:\bcd-backup
```

**Herstel voor UEFI/GPT-servers (standaard op moderne servers):** wijs in `diskpart` tijdelijk schijfletter `S:` toe aan de kleine `FAT32` EFI-systeempartitie (meestal 100 tot 300 MB) en bouw de opstartbestanden en BCD opnieuw op met `bcdboot`.

```cmd danger admin
REM In diskpart: selecteer het juiste FAT32 EFI-volume (voorbeeld: volume 2)
diskpart
select volume 2
assign letter=S
exit

REM Hernoem eventuele corrupte BCD en maak nieuwe UEFI-bootbestanden aan
ren S:\EFI\Microsoft\Boot\BCD BCD.bak
bcdboot C:\Windows /s S: /f UEFI
```

**Herstel voor oudere BIOS/MBR-servers:** gebruik `bootrec` om het bootrecord en de BCD-store te herstellen.

```cmd danger admin
bootrec /fixmbr
bootrec /fixboot
bootrec /scanos
bootrec /rebuildbcd
```

Sluit de opdrachtprompt en herstart de server om te testen of Windows Server weer normaal opstart.

## Voorbeeld

Onderstaande uitvoer in WinRE op een Hyper-V Gen2-server (`SRV-SQL01`) laat zien hoe de FAT32 EFI-partitie wordt herkend en hoe `bcdboot` de opstartbestanden herstelt.

```text output
X:\Sources> diskpart
DISKPART> list volume

  Volume ###  Ltr  Label        Fs     Type        Size     Status     Info
  ----------  ---  -----------  -----  ----------  -------  ---------  --------
  Volume 0     D   SSS_X64FRE   UDF    DVD-ROM     5210 MB  Healthy
  Volume 1     C   OS           NTFS   Partition    119 GB  Healthy
  Volume 2         SYSTEM       FAT32  Partition    100 MB  Healthy    Hidden
  Volume 3         Recovery     NTFS   Partition    650 MB  Healthy    Hidden

DISKPART> select volume 2
Volume 2 is the selected volume.
DISKPART> assign letter=S
DiskPart successfully assigned the drive letter or mount point.
DISKPART> exit

X:\Sources> bcdboot C:\Windows /s S: /f UEFI
Boot files successfully created.
```

## Veelvoorkomende fouten

- **`bootrec /fixboot` geeft `Access is denied` op UEFI-servers:** Dit is normaal gedrag bij UEFI/GPT-installaties. Gebruik in plaats daarvan `bcdboot C:\Windows /s S: /f UEFI` nadat je de FAT32 EFI-partitie een tijdelijke letter hebt gegeven.
- **Verkeerde schijfletter gebruikt in WinRE:** In WinRE krijgt de System Reserved-partitie soms letter `C:` en staat de Windows-map op `D:`. Controleer altijd met `dir C:\Windows` of `dir D:\Windows` welk volume het besturingssysteem bevat.
- **Secure Boot of storage-driver ontbreekt in Hyper-V/VMware:** Wanneer `INACCESSIBLE_BOOT_DEVICE` blijft optreden terwijl de BCD gezond is, controleer dan de VM-firmware-instellingen (Secure Boot-template) of ontbrekende storage-controllerdrivers (zoals VirtIO of VMware PVSCSI).
- **Vergeten veilige modus weer uit te schakelen:** Als je tijdens troubleshooting `bcdedit /set {default} safeboot minimal` hebt gebruikt, blijft de server in Safe Mode starten totdat je `bcdedit /deletevalue {default} safeboot` uitvoert.

## Controle achteraf

Controleer zodra Windows Server weer normaal is opgestart in een verhoogde opdrachtprompt of de actieve bootvermeldingen correct verwijzen naar de systeempartitie.

```cmd safe
bcdedit /enum {current}
```

Controleer in de uitvoer dat `device` en `osdevice` naar `partition=C:` verwijzen, dat `path` overeenkomt met `\Windows\system32\winload.efi` (UEFI) of `winload.exe` (BIOS), en dat er geen tijdelijke `safeboot`-vlag meer actief is.
---
id: wsrv-troubleshoot-windows-update-reset-catroot
title: Vastgelopen Windows Update-componenten resetten (SoftwareDistribution en Catroot2)
category: windows-server
subcategory: Troubleshooting
description: Reset beschadigde Windows Update-caches (SoftwareDistribution en Catroot2) en herstart update-services om foutcodes en vastgelopen scans op Windows Server op te lossen.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, Windows Update, PowerShell, WSUS, Services]
tags: [windows update, softwaredistribution, catroot2, wuauserv, bits, cryptsvc, wsus, patchbeheer, troubleshooting, reset]
wp: [P2-K1-W2, P2-K2-W2]
related: [wsus-client-reporting-diagnose, wsrv-troubleshoot-sfc-dism-component-store, service-start-niet-diagnosepad, schijf-vol-windows-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Windows Update op een Windows Server blijft hangen op *Checking for updates*, herhaaldelijk mislukt met foutcodes zoals `0x80070002`, `0x80240034` of `0x800f0922`, of corrupte pakketten blijft proberen te installeren, is de lokale updatecache vaak beschadigd. Windows bewaart gedownloade updates en metadata in `%SystemRoot%\SoftwareDistribution` en cryptografische handtekeningdatabases voor updatepakketten in `%SystemRoot%\System32\catroot2`.

Door de betrokken services netjes te stoppen en beide mappen te hernoemen (in plaats van direct te verwijderen), dwing je Windows Server om schone databases aan te maken en updates opnieuw te verifiëren bij Microsoft Update of de lokale WSUS-server. Geïnstalleerde updates worden hierdoor niet verwijderd; alleen de lokale updategeschiedenis in de grafische interface en de tijdelijke downloadcache worden opnieuw opgebouwd.

| Onderdeel | Pad of servicenaam | Functie bij Windows Update |
| --- | --- | --- |
| Windows Update-service | `wuauserv` | Coördineert detectie, download en installatie van updates |
| Cryptographic Services | `cryptsvc` | Verifieert digitale handtekeningen van updatecatalogi (`catroot2`) |
| BITS-service | `bits` | Verzorgt achtergronddownloads van updatebestanden |
| Windows Installer | `msiserver` | Verwerkt `.msi`- en `.msp`-pakketten tijdens updates |
| `SoftwareDistribution` | `%SystemRoot%\SoftwareDistribution` | Lokale cache voor gedownloade updates en `DataStore.edb` |
| `catroot2` | `%SystemRoot%\System32\catroot2` | Handtekeningdatabase voor Windows- en driverpakketten |

Hernoem de mappen altijd eerst naar `.old` zodat je bij een onverwachte fout de oorspronkelijke staat kunt inzien en pas na een geslaagde updatescan de oude mappen verwijdert.

## Stappenplan

Controleer eerst de huidige status van de vier relevante services en de beschikbare schijfruimte op `C:`.

```powershell safe
Get-Service -Name wuauserv, cryptsvc, bits, msiserver |
    Select-Object Name, Status, StartType | Format-Table -AutoSize
Get-Volume -DriveLetter C | Select-Object DriveLetter, SizeRemaining, Size
```

Stop de update-services, hernoem `SoftwareDistribution` en `catroot2` met een tijdstempel en start de services daarna weer in de juiste volgorde.

```powershell change admin
$stempel = Get-Date -Format "yyyyMMdd-HHmm"
$services = @("wuauserv", "cryptsvc", "bits", "msiserver")

# Services stoppen
foreach ($svc in $services) {
    Stop-Service -Name $svc -Force -ErrorAction SilentlyContinue
}

# Eventuele achtergebleven BITS-wachtrijbestanden opschonen
Remove-Item -Path "$env:ALLUSERSPROFILE\Microsoft\Network\Downloader\qmgr*.dat" -Force -ErrorAction SilentlyContinue

# Mappen veilig hernoemen
if (Test-Path "$env:SystemRoot\SoftwareDistribution") {
    Rename-Item -Path "$env:SystemRoot\SoftwareDistribution" -NewName "SoftwareDistribution.$stempel.old"
}
if (Test-Path "$env:SystemRoot\System32\catroot2") {
    Rename-Item -Path "$env:SystemRoot\System32\catroot2" -NewName "catroot2.$stempel.old"
}

# Services opnieuw starten
foreach ($svc in @("cryptsvc", "bits", "wuauserv", "msiserver")) {
    Start-Service -Name $svc -ErrorAction SilentlyContinue
}
```

Start daarna een nieuwe updatescan op de server en genereer bij blijvende fouten een leesbaar `WindowsUpdate.log`.

```powershell change admin
UsoClient StartScan
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP02.contoso.local` laat zien dat de services schoon herstarten en dat Windows direct een nieuwe `SoftwareDistribution`- en `catroot2`-map aanmaakt.

```text output
PS C:\> Get-Service -Name wuauserv, cryptsvc, bits, msiserver | Format-Table Name, Status, StartType -AutoSize

Name      Status  StartType
----      ------  ---------
bits      Running Manual
cryptsvc  Running Automatic
msiserver Stopped Manual
wuauserv  Running Manual

PS C:\> Get-ChildItem -Path "$env:SystemRoot\SoftwareDistribution*", "$env:SystemRoot\System32\catroot2*" |
>> Select-Object Name, LastWriteTime

Name                                  LastWriteTime
----                                  -------------
SoftwareDistribution                  9-12-2026 15:44:12
SoftwareDistribution.20261209-1543.old 9-12-2026 15:10:02
catroot2                              9-12-2026 15:44:10
catroot2.20261209-1543.old            9-12-2026 15:09:58
```

## Veelvoorkomende fouten

- **`Access is denied` bij hernoemen van `catroot2`:** De Cryptographic Services-service (`cryptsvc`) herstart soms automatisch direct na het stoppen. Stop `cryptsvc` en voer `Rename-Item` direct in hetzelfde scriptblok uit zonder pauze ertussen.
- **`SoftwareDistribution` blijft vergrendeld:** Controleer of de Update Orchestrator-service (`UsoSvc`) of een actieve `TiWorker.exe`-installatie nog bezig is; wacht tot een lopende installatie is afgerond voordat je de cache reset.
- **Vergeten WSUS-clientinstellingen te controleren:** Als updates na de reset nog steeds falen met `0x8024401c` of `0x80244022`, ligt de oorzaak vaak bij WSUS (bijvoorbeeld een volle IIS-app-pool op de WSUS-server) en niet bij de lokale cache.
- **Oude `.old`-mappen laten staan op een krappe systeemschijf:** `SoftwareDistribution.old` kan enkele gigabytes groot zijn. Verwijder beide `.old`-mappen zodra de eerste nieuwe updatescan en -installatie is geslaagd.

## Controle achteraf

Controleer dat de nieuwe mappen zijn aangemaakt, dat `wuauserv` en `cryptsvc` draaien en exporteer bij twijfel de meest recente Windows Update-logregels.

```powershell safe
Get-Service -Name wuauserv, cryptsvc, bits | Select-Object Name, Status
Get-WindowsUpdateLog -LogPath "C:\Temp\WindowsUpdate.log"
Get-Content -Path "C:\Temp\WindowsUpdate.log" -Tail 25
```

Controleer in `WindowsUpdate.log` dat de server zonder foutcodes contact maakt met Windows Update of de geconfigureerde WSUS-server en dat de nieuwe `SoftwareDistribution\DataStore`-map is gevuld.
---
id: wsrv-troubleshoot-ad-replication-8453-8606
title: Veelvoorkomende AD-replicatiefouten (8453, 8606, 1722, 1256) herkennen en oplossen
category: windows-server
subcategory: Troubleshooting
description: Diagnosticeer en herstel kritieke Active Directory-replicatiefouten 8453, 8606, 1722 en 1256 met repadmin, dcdiag en gerichte netwerk- en objectcontroles.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Active Directory, repadmin, dcdiag, PowerShell]
tags: [ad replicatie, 8453, 8606, 1722, 1256, repadmin, dcdiag, lingering objects, rpc, active directory]
wp: [P2-K1-W2, P2-K2-W2]
related: [ad-replicatie-repadmin-dcdiag, wsrv-troubleshoot-netlogon-debug-logging, wsrv-troubleshoot-kerberos-event-logging, ad-secure-channel-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gezonde Active Directory-replicatie zorgt ervoor dat wachtwoordwijzigingen, nieuwe gebruikers, GPO-updates en DNS-records consistent over alle domeincontrollers worden verspreid. Wanneer replicatie stopt, ontstaan er snel onverklaarbare aanmeldfouten, ontbrekende objecten of vastgelopen DNS-zones. Met `repadmin` en `dcdiag` lees je de exacte Win32-foutcode uit die de oorzaak direct afbakent.

Vier foutcodes komen in de praktijk het vaakst voor: **8453** (ontbrekende replicatierechten), **8606** (lingering objects door een te lang offline gebleven DC), **1722** (RPC-server onbereikbaar door firewall, netwerk of gestopte service) en **1256** (doelsysteem onbereikbaar door DNS, netwerk of Kerberos-problemen). Door per foutcode het juiste diagnosepad te volgen voorkom je gevaarlijke ingrepen zoals onnodige demoties of dataverlies.

| Foutcode | Melding | Kernoorzaak | Eerste herstelrichting |
| --- | --- | --- | --- |
| `8453` | Replication access was denied | Ontbrekende AD-rechten (`Replicating Directory Changes`), corrupte ACL of RODC/kerberos-probleem | Controleer rechten op Naming Context, `Enterprise Domain Controllers` en eventuele ACL-wijzigingen |
| `8606` | Insufficient attributes were given to create an object | Lingering objects op bron-DC (langer offline dan Tombstone Lifetime) bij Strict Replication Consistency | Controleer met `repadmin /removelingeringobjects ... /advisory_mode` en schoon op |
| `1722` | The RPC server is unavailable | Firewall blokkeert TCP 135 of dynamische RPC-poorten (`49152-65535`), DNS-fout of gestopte service | Test poort 135/RPC, DNS CNAME-records (`_msdcs`) en NTDS/RPCSS-services |
| `1256` | The remote system is not available | Netwerkverbreking, ontbrekend DNS-record of verlopen Kerberos-ticket/tijdsverschil | Controleer DNS, ping/poort 389/88 en `w32tm /query /status` |

Voer bij fout `8606` **altijd eerst** een dry-run uit met `/advisory_mode` en controleer het Directory Service-logboek voordat je lingering objects daadwerkelijk laat verwijderen.

## Stappenplan

Breng eerst forestbreed de replicatiestatus, eventuele foutcodes en DNS/replicatietests in kaart.

```cmd safe
repadmin /replsummary
repadmin /showrepl * /errorsonly
dcdiag /test:Replications /test:DNS /test:Services
```

Test bij fout `1722` of `1256` de netwerk- en RPC-bereikbaarheid, DNS-resolutie van het DC-GUID CNAME-record en de tijdsynchronisatie richting de partner-DC (bijvoorbeeld `SRV-DC02.contoso.local`).

```powershell safe
# Test RPC Endpoint Mapper (135), LDAP (389) en Kerberos (88)
foreach ($poort in 135, 389, 88, 445) {
    Test-NetConnection -ComputerName "SRV-DC02.contoso.local" -Port $poort |
        Select-Object ComputerName, RemotePort, TcpTestSucceeded
}

# Controleer Tombstone Lifetime van het forest (relevant bij fout 8606)
$dsPad = "CN=Directory Service,CN=Windows NT,CN=Services,$((Get-ADRootDSE).configurationNamingContext)"
Get-ADObject -Identity $dsPad -Properties tombstoneLifetime | Select-Object Name, tombstoneLifetime
```

Controleer bij fout `8606` eerst de DSA-GUID van een gezonde bron-DC met `repadmin /showrepl` en draai daarna een niet-destructieve controle met `/advisory_mode`. Kijk vervolgens in het `Directory Service`-logboek (Event ID `1938` en `1946`) welke lingering objects zijn gevonden.

```cmd safe
REM Haal de DSA Object GUID van de gezonde bron-DC op
repadmin /showrepl SRV-DC01.contoso.local | findstr /i "DSA Object GUID"

REM Alleen-lezen controle op lingering objects (past nog niets aan)
repadmin /removelingeringobjects SRV-DC02.contoso.local 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d "DC=contoso,DC=local" /advisory_mode
```

Pas zodra je de lijst met gevonden lingering objects in het Directory Service-logboek hebt geverifieerd, voer je het commando uit zonder `/advisory_mode` en forceer je daarna een replicatieslag.

```cmd admin
repadmin /removelingeringobjects SRV-DC02.contoso.local 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d "DC=contoso,DC=local"
repadmin /syncall /AdeP
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` toont eerst een fout `1722` in `repadmin /showrepl * /errorsonly` en daarna een herstelde replicatie na het openen van de RPC-firewallregels.

```text output
C:\> repadmin /showrepl * /errorsonly
Default-First-Site-Name\SRV-DC01
DC=contoso,DC=local
    Default-First-Site-Name\SRV-DC02 via RPC
        DSA object GUID: 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d
        Last attempt @ 2026-12-09 15:52:11 failed, result 1722 (0x6ba):
            The RPC server is unavailable.
        4 consecutive failure(s).
        Last success @ 2026-12-09 14:40:02.

C:\> repadmin /replsummary
Replication Summary Start Time: 2026-12-09 16:04:18

Source DSA          largest delta    fails/total %%   error
 SRV-DC01                  12m:04s    0 /   5    0
 SRV-DC02                  08m:41s    0 /   5    0
```

## Veelvoorkomende fouten

- **Strict Replication Consistency uitschakelen bij fout `8606`:** Het uitschakelen van Strict Replication Consistency lijkt de fout te verbergen, maar verspreidt juist verouderde lingering objects door het hele forest. Verwijder altijd de lingering objects met `repadmin /removelingeringobjects`.
- **Verkeerde volgorde van doel-DC en bron-GUID bij `/removelingeringobjects`:** De eerste parameter is de DC die opgeschoond wordt (met de lingering objects) en de tweede parameter is de DSA-GUID van een gezonde, gezaghebbende DC. Omwisselen kan geldige objecten verwijderen; test daarom altijd eerst met `/advisory_mode`.
- **Alleen TCP 135 openen bij fout `1722`:** AD-replicatie gebruikt naast poort 135 ook dynamische RPC-poorten (`49152-65535`) of een vaste NTDS-replicatiepoort. Als een tussenliggende firewall alleen poort 135 doorlaat, blijft fout `1722` optreden.
- **Kapotte DNS `_msdcs`-records over het hoofd zien:** Domeincontrollers repliceren op basis van `<DSA-GUID>._msdcs.<forest>`. Als dat CNAME-record ontbreekt of naar een oud IP verwijst, treden fout `1722` of `1256` op. Herregistreer DNS-records op de DC met `nltest /dsregdns`.

## Controle achteraf

Verifieer dat alle replicatiepartners 0 fouten rapporteren en dat `dcdiag` geen replicatie- of DNS-waarschuwingen meer geeft.

```cmd safe
repadmin /replsummary
repadmin /showrepl * /errorsonly
dcdiag /test:Replications
```

`repadmin /replsummary` moet bij zowel Source DSA als Destination DSA `0` fouten tonen en `repadmin /showrepl * /errorsonly` moet leeg blijven.
