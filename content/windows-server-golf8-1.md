---
id: windows-server-ad-gpo-backup-restore-powershell
title: GPO-back-up en herstel met PowerShell
category: windows-server
subcategory: Active Directory
description: Maak back-ups van Group Policy Objects en herstel of importeer ze betrouwbaar met PowerShell-cmdlets.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, Group Policy]
tags: [gpo, group policy, backup-gpo, restore-gpo, import-gpo, active directory, powershell, sysvol, disaster recovery, migration table, gpo herstellen, windows server]
wp: [B1-K2-W1, B1-K2-W2]
related: [gpo-beheer-powershell, windows-server-ad-ds-ntds-snapshot-dsamain-bekijken, ad-ds-forest-installeren, fileserver-agdlp-smbshare]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een foutieve wijziging in een Group Policy Object (GPO) kan direct grote gevolgen hebben voor werkstations en servers in een Active Directory-domein. Met de PowerShell-module `GroupPolicy` maak je geautomatiseerd back-ups van losse of alle GPO's en zet je instellingen snel terug zonder handmatig klikwerk in de Group Policy Management Console (GPMC).

Een GPO bestaat uit twee delen: de Group Policy Container (GPC) in Active Directory en de Group Policy Template (GPT) in de `SYSVOL`-map. De cmdlet `Backup-GPO` slaat beide onderdelen inclusief beveiligingsrechten en WMI-filterverwijzingen op in een tijdgestempelde map met een eigen Back-up-GUID.

| Cmdlet | Functie | Behoudt GPO-GUID en rechten | Ondersteunt Migration Table |
| --- | --- | --- | --- |
| `Backup-GPO` | Maakt back-up van een of alle GPO's naar schijf | Ja (in back-upmap) | Nee |
| `Restore-GPO` | Herstelt bestaande of verwijderde GPO naar originele staat | Ja | Nee |
| `Import-GPO` | Importeert instellingen in bestaande of nieuwe doel-GPO | Nee (doel-GPO behoudt rechten) | Ja |
| `Get-GPOReport` | Exporteert leesbaar HTML- of XML-overzicht | N.v.t. | Nee |

Gebruik `Restore-GPO` wanneer je binnen hetzelfde domein een per ongeluk gewijzigde of verwijderde GPO wilt terugzetten. Kies `Import-GPO` wanneer je instellingen vanuit een testdomein of sjabloon naar een andere GPO overzet; met `-MigrationTable` vertaal je daarbij domeinspecifieke SID's en UNC-paden.

## Stappenplan

Controleer eerst welke GPO's in het domein aanwezig zijn en of er al back-ups op de doelmap staan.

```powershell safe
Import-Module GroupPolicy
Get-GPO -All -Domain "contoso.local" | Select-Object DisplayName, Id, ModificationTime
Get-ChildItem -Path "C:\Backups\GPO" -ErrorAction SilentlyContinue
```

Maak daarna een map aan (indien nog niet aanwezig) en maak een volledige back-up van alle GPO's inclusief opmerking. Vervang het pad door een veilige back-uplocatie of netwerkshare.

```powershell change admin
$backupPad = "C:\Backups\GPO\2026-12-06"
New-Item -Path $backupPad -ItemType Directory -Force | Out-Null

# Alle GPO's back-uppen met beschrijving
Backup-GPO -All -Path $backupPad -Domain "contoso.local" -Comment "Voor onderhoudsvenster"

# Een enkele GPO terugzetten naar de meest recente back-up in deze map
Restore-GPO -Name "Werkstation-Beveiliging" -Path $backupPad -Domain "contoso.local"
```

Wil je instellingen uit een back-up in een nieuwe of aparte test-GPO inlezen, gebruik dan `Import-GPO`. De parameter `-CreateIfNeeded` maakt de doel-GPO automatisch aan als deze nog niet bestaat.

```powershell change admin
Import-GPO -BackupGpoName "Werkstation-Beveiliging" `
    -TargetName "Werkstation-Beveiliging-Test" `
    -Path "C:\Backups\GPO\2026-12-06" `
    -CreateIfNeeded
```

## Voorbeeld

Onderstaande uitvoer toont het maken van een enkele back-up en het direct herstellen ervan op domeincontroller `SRV-DC01` binnen `contoso.local`.

```text output
PS C:\> Backup-GPO -Name "Werkstation-Beveiliging" -Path "C:\Backups\GPO\2026-12-06" -Server "SRV-DC01.contoso.local"

DisplayName     : Werkstation-Beveiliging
GpoId           : 4a9e8b12-3f6d-4c21-9b10-7e8a2f1c0044
Id              : c71d4e90-81ab-4f55-a12c-90d3411ee201
BackupDirectory : C:\Backups\GPO\2026-12-06
CreationTime    : 6-12-2026 20:15:11
DomainName      : contoso.local
Comment         : Voor onderhoudsvenster

PS C:\> Restore-GPO -Name "Werkstation-Beveiliging" -Path "C:\Backups\GPO\2026-12-06" -Server "SRV-DC01.contoso.local"

DisplayName      : Werkstation-Beveiliging
DomainName       : contoso.local
Owner            : CONTOSO\Domain Admins
Id               : 4a9e8b12-3f6d-4c21-9b10-7e8a2f1c0044
GpoStatus        : AllSettingsEnabled
ModificationTime : 6-12-2026 20:18:42
```

## Veelvoorkomende fouten

- **Verwijderde GPO-koppelingen niet hersteld:** Wanneer een GPO volledig was verwijderd, herstelt `Restore-GPO` het object zelf, maar niet de koppelingen (links) naar de OU's. Koppel de GPO daarna opnieuw met `New-GPLink`.
- **Onvoldoende machtigingen op `SYSVOL` of Active Directory:** Draai het script met een account dat lid is van Domain Admins of gedelegeerde GPO-rechten bezit, en start PowerShell als administrator.
- **Hardcoded SID's of UNC-paden bij `Import-GPO`:** Zonder Migration Table (`.migtable`) verwijzen instellingen zoals Restricted Groups of folder redirection nog naar het brondomein.
- **Verkeerde back-upversie gekozen:** Als dezelfde map meerdere back-ups van dezelfde GPO bevat, herstelt `-Name` automatisch de nieuwste; specificeer `-BackupId` als je een oudere versie wilt terugzetten.

## Controle achteraf

Controleer na het herstellen of de GPO-versienummers tussen AD en `SYSVOL` overeenkomen en exporteer een rapport ter verificatie.

```powershell safe
Get-GPO -Name "Werkstation-Beveiliging" -Server "SRV-DC01.contoso.local" |
    Select-Object DisplayName, GpoStatus, ModificationTime,
        @{Name='UserDS';Expression={$_.User.DSVersion}},
        @{Name='UserSysvol';Expression={$_.User.SysvolVersion}},
        @{Name='CompDS';Expression={$_.Computer.DSVersion}},
        @{Name='CompSysvol';Expression={$_.Computer.SysvolVersion}}

Get-GPOReport -Name "Werkstation-Beveiliging" -ReportType Html -Path "C:\Backups\GPO\controle.html"
```

Controleer in de uitvoer dat `UserDS` gelijk is aan `UserSysvol` en `CompDS` gelijk is aan `CompSysvol`. Test het beleid vervolgens op een representatief werkstation met `gpupdate /force` en `gpresult /r`.
---
id: windows-server-ad-ds-ntds-snapshot-dsamain-bekijken
title: Active Directory-snapshot maken en bekijken met ntdsutil en dsamain
category: windows-server
subcategory: Active Directory
description: Maak een VSS-snapshot van de Active Directory-database en lees oude objectgegevens uit via een tijdelijke LDAP-instantie met dsamain.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Active Directory, PowerShell, NTDS]
tags: [ntdsutil, dsamain, ad snapshot, active directory, vss, ntds.dit, ldap, objecten vergelijken, domain controller, ldp, recovery, windows server]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-ds-forest-installeren, windows-server-ad-gpo-backup-restore-powershell, gpo-beheer-powershell, windows-server-dns-socket-pool-cache-locking-beveiliging]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer attributen van een gebruiker, groep of computerobject in Active Directory per ongeluk zijn overschreven, biedt de AD Prullenbak geen uitkomst omdat het object niet is verwijderd. Met een Volume Shadow Copy Service (VSS)-snapshot van `ntds.dit` via `ntdsutil` en het hulpprogramma `dsamain` open je een momentopname als alleen-lezen LDAP-instantie. Zo vergelijk je veilig oude en huidige waarden zonder de domeincontroller opnieuw op te starten in Directory Services Restore Mode (DSRM).

Een AD-snapshot vervangt geen volledige System State-back-up. De snapshot is strikt read-only en bedoeld voor inspectie, vergelijking en het selectief terugzetten van waarden via PowerShell of LDIFDE.

| Hulpprogramma / Commando | Doel | Belangrijke aandachtspunten |
| --- | --- | --- |
| `ntdsutil snapshot` | Maakt, beheert en koppelt VSS-snapshots van `ntds.dit` | Vereist actieve VSS-service en lokale adminrechten |
| `mount` (in `ntdsutil`) | Koppelt snapshot aan een tijdelijk pad op `C:\` | Onthoud het volledige `$SNAP_...`-pad |
| `dsamain -dbpath ... -ldapport` | Publiceert gekoppelde `ntds.dit` via een alternatieve LDAP-poort | Blijft op de voorgrond draaien tot `Ctrl+C` |
| `Get-ADUser -Server host:poort` | Leest attributen uit de snapshot via PowerShell | Alleen leesoperaties zijn toegestaan |

## Stappenplan

Maak op de domeincontroller een nieuwe snapshot aan, bekijk de beschikbare snapshots en koppel de gewenste momentopname met `ntdsutil`.

```cmd admin
ntdsutil
snapshot
activate instance ntds
create
list all
mount 1
quit
quit
```

Noteer het koppelpad dat `mount 1` teruggeeft, bijvoorbeeld `C:\$SNAP_202612062020_VOLUMEC$\`. Start daarna `dsamain` in een apart opdrachtpromptvenster als administrator en kies een vrije TCP-poort boven 1024, zoals `50000`.

```cmd admin
dsamain -dbpath "C:\$SNAP_202612062020_VOLUMEC$\Windows\NTDS\ntds.dit" -ldapport 50000
```

Laat dit venster openstaan zolang je de gegevens bekijkt. Open een PowerShell-venster en vergelijk een object uit de snapshot met de actuele Active Directory-database.

```powershell safe
# Huidige groepslidmaatschappen en omschrijving opvragen
$nu = Get-ADUser -Identity "j.devries" -Properties Description, Department, MemberOf -Server "SRV-DC01.contoso.local"

# Zelfde gebruiker uit de gekoppelde snapshot op poort 50000 opvragen
$oud = Get-ADUser -Identity "j.devries" -Properties Description, Department, MemberOf -Server "SRV-DC01.contoso.local:50000"

Compare-Object -ReferenceObject $oud.MemberOf -DifferenceObject $nu.MemberOf
```

Sluit na afloop `dsamain` met `Ctrl+C` en ontkoppel de snapshot direct weer in `ntdsutil` zodat er geen onnodige VSS-koppelingen op de schijf achterblijven.

```cmd admin
ntdsutil "snapshot" "list mounted" "unmount 1" quit quit
```

## Voorbeeld

Hieronder zie je het starten van `dsamain` en het vergelijken van de gebruikersattributen op `SRV-DC01` in domein `contoso.local`.

```text output
C:\> dsamain -dbpath "C:\$SNAP_202612062020_VOLUMEC$\Windows\NTDS\ntds.dit" -ldapport 50000
EVENTLOG (Informational): NTDS General / Service Control : 1000
Microsoft Active Directory Domain Services startup complete, version 10.0.20348.2849

PS C:\> Get-ADUser -Identity "j.devries" -Properties Department -Server "SRV-DC01.contoso.local:50000" |
>> Select-Object SamAccountName, Department, DistinguishedName

SamAccountName Department DistinguishedName
-------------- ---------- -----------------
j.devries      Financien  CN=Jan de Vries,OU=Gebruikers,DC=contoso,DC=local
```

## Veelvoorkomende fouten

- **Poortconflict bij `dsamain`:** Als poort `389` of een andere bezette poort wordt gekozen, weigert `dsamain` te starten. Gebruik altijd een vrije hoge poort zoals `50000` of `51389`.
- **Verkeerd pad naar `ntds.dit`:** Controleer met `ntdsutil` waar `ntds.dit` staat; wanneer de database op een aparte schijf (zoals `D:\NTDS\ntds.dit`) staat, moet je ook het gekoppelde volume voor die schijf gebruiken.
- **Poging tot aanpassen van de snapshot:** Schrijfacties zoals `Set-ADUser` tegen poort `50000` mislukken met een weigering omdat de database via `dsamain` alleen-lezen is gekoppeld.
- **Vergeten te ontkoppelen:** Achtergebleven mounts en oude snapshots nemen op termijn veel VSS-schijfruimte in beslag. Verwijder verlopen snapshots met `delete` in `ntdsutil`.

## Controle achteraf

Verifieer nadat `dsamain` is afgesloten dat er geen snapshots meer zijn gekoppeld en dat de tijdelijke poort niet meer luistert.

```powershell safe
ntdsutil "snapshot" "list mounted" quit quit
Get-NetTCPConnection -LocalPort 50000 -ErrorAction SilentlyContinue
```

De eerste opdracht moet melden dat er geen gekoppelde snapshots aanwezig zijn en `Get-NetTCPConnection` moet geen actieve luisterende verbinding op poort `50000` meer teruggeven.
---
id: windows-server-dns-socket-pool-cache-locking-beveiliging
title: DNS Socket Pool en Cache Locking beveiligen op Windows Server
category: windows-server
subcategory: DNS
description: Verhard de Windows Server DNS-rol tegen DNS cache poisoning door de DNS Socket Pool en Cache Locking correct te configureren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, DNS]
tags: [dns, socket pool, cache locking, cache poisoning, kaminsky, dnscmd, dnsserver, poortrandomisatie, ttl, recursie, dns beveiliging, windows server]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [dns-server-zones-records, ad-ds-forest-installeren, windows-server-dhcp-policy-pxe-uefi-bios-opties, windows-server-ad-ds-ntds-snapshot-dsamain-bekijken]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een recursieve DNS-server slaat antwoorden van externe DNS-servers tijdelijk op in zijn cache. Bij een DNS cache poisoning-aanval (zoals de Kaminsky-aanval) probeert een aanvaller een vervalst DNS-antwoord in die cache te injecteren door het transactie-ID en de bronpoort te raden. Windows Server biedt twee kernmechanismen om dit risico sterk te verkleinen: **DNS Socket Pool** en **DNS Cache Locking**.

- **DNS Socket Pool** laat de DNS-service willekeurige bronpoorten uit een grote pool kiezen voor uitgaande recursieve queries. Hoe groter de pool (bereik `0` tot `10000`, standaard `2500`), hoe moeilijker de bronpoort te voorspellen is.
- **DNS Cache Locking** voorkomt dat een gecacht record mag worden overschreven gedurende een ingesteld percentage van zijn Time to Live (TTL). De standaardwaarde is `100` procent, waardoor een record pas na het volledig verlopen van de TTL kan worden vervangen.

| Beveiligingsfunctie | Instelling / Cmdlet | Standaardwaarde | Service-herstart nodig |
| --- | --- | --- | --- |
| DNS Socket Pool-grootte | `dnscmd /config /socketpoolsize` | `2500` poorten | Ja (`Restart-Service DNS`) |
| Uitgesloten poortreeksen | `dnscmd /config /socketpoolexcludedportranges` | Leeg | Ja (`Restart-Service DNS`) |
| DNS Cache Locking | `Set-DnsServerCache -LockingPercent` | `100` procent | Nee (direct actief) |
| DNS-cache legen | `Clear-DnsServerCache` | N.v.t. | Nee |

## Stappenplan

Controleer eerst de huidige instellingen voor DNS Cache Locking en de Socket Pool op de DNS-server.

```powershell safe
Get-DnsServerCache -ComputerName "SRV-DC01.contoso.local" |
    Select-Object LockingPercent, MaxTtl, MaxNegativeTtl, PollutionProtection

dnscmd SRV-DC01.contoso.local /info /socketpoolsize
dnscmd SRV-DC01.contoso.local /info /socketpoolexcludedportranges
```

Verhoog de Socket Pool-grootte naar bijvoorbeeld `4000` poorten, sluit indien nodig specifieke poorten uit die door andere services op dezelfde server worden gebruikt, en zet Cache Locking expliciet op `100` procent. Herstart daarna de DNS-service zodat de nieuwe Socket Pool wordt gereserveerd.

```powershell change admin
# Cache Locking en Pollution Protection afdwingen
Set-DnsServerCache -ComputerName "SRV-DC01.contoso.local" `
    -LockingPercent 100 `
    -PollutionProtection $true

# Socket Pool vergroten en eventueel een eigen applicatiepoort uitsluiten
dnscmd SRV-DC01.contoso.local /config /socketpoolsize 4000
dnscmd SRV-DC01.contoso.local /config /socketpoolexcludedportranges 50000-50050

# DNS-service herstarten om Socket Pool-wijziging te activeren
Restart-Service -Name DNS -Force
```

## Voorbeeld

De onderstaande uitvoer laat zien hoe de verharde DNS-instellingen op `SRV-DC01` binnen `contoso.local` worden uitgelezen na herstart van de DNS-service.

```text output
PS C:\> Get-DnsServerCache -ComputerName "SRV-DC01.contoso.local" | Format-List LockingPercent, PollutionProtection

LockingPercent      : 100
PollutionProtection : True

PS C:\> dnscmd SRV-DC01.contoso.local /info /socketpoolsize

Query result:
Dword:  4000 (00000fa0)
Command completed successfully.

PS C:\> Resolve-DnsName -Name "SRV-DC01.contoso.local" -Server "127.0.0.1"

Name                   Type   TTL   Section    IPAddress
----                   ----   ---   -------    ---------
SRV-DC01.contoso.local A      3600  Answer     192.168.10.10
```

## Veelvoorkomende fouten

- **DNS-service niet herstart na Socket Pool-wijziging:** Het aanpassen van `socketpoolsize` schrijft de waarde in het register, maar wordt pas actief na `Restart-Service DNS`.
- **Poortconflicten met andere applicaties:** Een grote Socket Pool (bijvoorbeeld `10000`) claimt duizenden UDP-poorten bij het starten van de DNS-service. Als een andere applicatie een vaste poort in dat bereik nodig heeft, sluit die poort dan uit via `/socketpoolexcludedportranges`.
- **Vertraagde zichtbaarheid van gewijzigde externe records:** Bij `LockingPercent 100` blijven externe records strikt gecacht tot de TTL afloopt. Voer na een geplande externe IP-wijziging zo nodig handmatig `Clear-DnsServerCache -Force` uit.
- **Socket Pool op `0` gezet:** De waarde `0` schakelt bronpoortrandomisatie volledig uit en maakt de server kwetsbaar voor spoofing. Zet deze nooit op `0` in een productieomgeving.

## Controle achteraf

Controleer in het Windows-gebeurtenislogboek (`DNS Server`) of de DNS-service foutloos is opgestart zonder poortconflicten en test zowel interne als externe naamomzetting.

```powershell safe
Get-Service -Name DNS
Get-WinEvent -LogName "DNS Server" -MaxEvents 10 | Select-Object TimeCreated, Id, LevelDisplayName, Message
Resolve-DnsName -Name "contoso.local" -Type NS -Server "SRV-DC01.contoso.local"
```

Zorg dat er geen waarschuwingen of fouten staan over het niet kunnen binden van sockets en dat clients in `contoso.local` probleemloos DNS-antwoorden ontvangen.
---
id: windows-server-dhcp-policy-pxe-uefi-bios-opties
title: DHCP-policies configureren voor PXE-boot met UEFI en BIOS
category: windows-server
subcategory: DHCP
description: Stuur BIOS- en UEFI-clients binnen dezelfde DHCP-scope automatisch het juiste PXE-bootbestand met DHCP Vendor Classes en policies.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, DHCP]
tags: [dhcp, dhcp policy, pxe, uefi, bios, vendor class, optie 66, optie 67, wds, netwerkboot, mdt, windows server]
wp: [B1-K2-W1, B1-K2-W2]
related: [dhcp-scope-beheren, dns-server-zones-records, windows-server-dns-socket-pool-cache-locking-beveiliging, windows-server-smb-compression-verkeer-versnellen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een modern bedrijfsnetwerk starten nieuwere systemen via UEFI PXE op, terwijl oudere of virtuele machines soms nog Legacy BIOS PXE gebruiken. Met statische DHCP-scopeopties 66 (Boot Server Host Name) en 67 (Bootfile Name) kun je slechts een enkel bootbestand per subnet uitdelen, waardoor een van beide clienttypen faalt bij netwerkboot.

Met DHCP-policies op Windows Server lees je de **Vendor Class Identifier (DHCP-optie 60)** uit het PXE-verzoek van de client en wijs je per firmware-architectuur het juiste opstartbestand toe. Waar mogelijk blijven IP Helpers (DHCP Relay op de router naar de WDS/deployment-server) de aanbevolen standaardmethode; wanneer je netwerkbeheer toch DHCP-opties 66 en 67 vereist, lossen DHCP-policies dit netjes op.

| Firmware-type | Vendor Class-string (Optie 60) | Voorbeeld Optie 67 (WDS) |
| --- | --- | --- |
| Legacy BIOS (x86/x64) | `PXEClient:Arch:00000` | `boot\x64\wdsnbp.com` |
| UEFI x64 (BC) | `PXEClient:Arch:00007` | `boot\x64\wdsmgfw.efi` |
| UEFI x64 (EBC) | `PXEClient:Arch:00009` | `boot\x64\wdsmgfw.efi` |
| UEFI x86 (32-bit) | `PXEClient:Arch:00006` | `boot\x86\wdsmgfw.efi` |

## Stappenplan

Controleer eerst welke DHCP-scopes, Vendor Classes en policies al aanwezig zijn op de DHCP-server.

```powershell safe
Get-DhcpServerv4Scope -ComputerName "SRV-DC01.contoso.local" | Select-Object ScopeId, Name, State
Get-DhcpServerv4Class -ComputerName "SRV-DC01.contoso.local" -Type Vendor | Select-Object Name, AsciiData
Get-DhcpServerv4Policy -ComputerName "SRV-DC01.contoso.local" -ScopeId "192.168.10.0"
```

Maak daarna de benodigde Vendor Classes aan voor Legacy BIOS en UEFI x64 (zowel architectuur `00007` als `00009`). Let op dat `-Data` de exacte ASCII-prefix bevat zonder spelfouten.

```powershell change admin
$dhcpServer = "SRV-DC01.contoso.local"
$scopeId    = "192.168.10.0"
$pxeServer  = "192.168.10.20"

# Vendor Classes registreren
Add-DhcpServerv4Class -ComputerName $dhcpServer -Name "PXEClient-BIOS" `
    -Type Vendor -Data "PXEClient:Arch:00000" -Description "Legacy BIOS PXE"
Add-DhcpServerv4Class -ComputerName $dhcpServer -Name "PXEClient-UEFI-x64-07" `
    -Type Vendor -Data "PXEClient:Arch:00007" -Description "UEFI x64 BC PXE"
Add-DhcpServerv4Class -ComputerName $dhcpServer -Name "PXEClient-UEFI-x64-09" `
    -Type Vendor -Data "PXEClient:Arch:00009" -Description "UEFI x64 EBC PXE"
```

Maak vervolgens per firmware-type een scope-policy aan met wildcard-matching en stel per policy optie 66 en optie 67 in. Verwijder eventuele conflicterende globale optie 66/67 op scope-niveau.

```powershell change admin
# Policy voor Legacy BIOS
Add-DhcpServerv4Policy -ComputerName $dhcpServer -Name "PXE-BIOS" `
    -ScopeId $scopeId -Condition OR -VendorClass EQ, "PXEClient-BIOS*"

Set-DhcpServerv4OptionValue -ComputerName $dhcpServer -ScopeId $scopeId `
    -PolicyName "PXE-BIOS" -OptionId 66 -Value $pxeServer
Set-DhcpServerv4OptionValue -ComputerName $dhcpServer -ScopeId $scopeId `
    -PolicyName "PXE-BIOS" -OptionId 67 -Value "boot\x64\wdsnbp.com"

# Policy voor UEFI x64 (Arch 00007 en 00009 gecombineerd met OR)
Add-DhcpServerv4Policy -ComputerName $dhcpServer -Name "PXE-UEFI-x64" `
    -ScopeId $scopeId -Condition OR -VendorClass EQ, "PXEClient-UEFI-x64-07*", "PXEClient-UEFI-x64-09*"

Set-DhcpServerv4OptionValue -ComputerName $dhcpServer -ScopeId $scopeId `
    -PolicyName "PXE-UEFI-x64" -OptionId 66 -Value $pxeServer
Set-DhcpServerv4OptionValue -ComputerName $dhcpServer -ScopeId $scopeId `
    -PolicyName "PXE-UEFI-x64" -OptionId 67 -Value "boot\x64\wdsmgfw.efi"
```

## Voorbeeld

Hieronder zie je de aangemaakte policies en hun gekoppelde PXE-opties op `SRV-DC01` in domein `contoso.local`.

```text output
PS C:\> Get-DhcpServerv4Policy -ComputerName "SRV-DC01.contoso.local" -ScopeId "192.168.10.0" |
>> Select-Object Name, ProcessingOrder, Enabled, Condition

Name         ProcessingOrder Enabled Condition
----         --------------- ------- ---------
PXE-BIOS                   1    True OR
PXE-UEFI-x64               2    True OR

PS C:\> Get-DhcpServerv4OptionValue -ComputerName "SRV-DC01.contoso.local" -ScopeId "192.168.10.0" -PolicyName "PXE-UEFI-x64"

OptionId   Name                 Type       Value                  VendorClass  PolicyName
--------   ----                 ----       -----                  -----------  ----------
66         Boot Server Host ... String     {192.168.10.20}                     PXE-UEFI-x64
67         Bootfile Name        String     {boot\x64\wdsmgfw.efi}             PXE-UEFI-x64
```

## Veelvoorkomende fouten

- **Wildcard (`*`) vergeten in de Vendor Class-voorwaarde:** Clients sturen extra tekst achter de architectuurcode mee (zoals `:UNDI:003016`). Zonder afsluitende `*` komt de policy nooit overeen.
- **Alleen `Arch:00007` geconfigureerd:** Sommige UEFI-netwerkkaarten en hypervisors melden zich met `Arch:00009`. Neem altijd zowel `00007` als `00009` op in de UEFI x64-policy.
- **Conflicterende Scope- of Serveropties 66/67:** Als optie 60, 66 of 67 nog statisch op server- of scopeniveau staat, kan een client het verkeerde opstartbestand of dubbele antwoorden ontvangen.
- **Backslash versus slash in Optie 67:** Windows Deployment Services verwacht doorgaans `boot\x64\wdsmgfw.efi`; een typfout in het pad leidt direct tot een TFTP-foutmelding (`File not found`).

## Controle achteraf

Controleer de policy-instellingen met PowerShell en test de PXE-boot met zowel een Generation 1 (BIOS) als een Generation 2 (UEFI) virtuele machine in hetzelfde VLAN.

```powershell safe
Get-DhcpServerv4Policy -ComputerName "SRV-DC01.contoso.local" -ScopeId "192.168.10.0" | Format-List Name, Enabled, VendorClass
Get-DhcpServerv4OptionValue -ComputerName "SRV-DC01.contoso.local" -ScopeId "192.168.10.0" -PolicyName "PXE-BIOS"
Get-DhcpServerv4OptionValue -ComputerName "SRV-DC01.contoso.local" -ScopeId "192.168.10.0" -PolicyName "PXE-UEFI-x64"
```

Controleer op het opstartscherm van beide testclients dat de BIOS-client `wdsnbp.com` laadt en de UEFI-client `wdsmgfw.efi` ophaalt vanaf de opgegeven bootserver.
---
id: windows-server-smb-compression-verkeer-versnellen
title: SMB-compressie inschakelen en testen op Windows Server
category: windows-server
subcategory: Bestandsdiensten
description: Verminder netwerkbelasting en versnel grote bestandsoverdrachten over SMB 3.1.1 door SMB-compressie op share-, server- of clientniveau in te schakelen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, SMB]
tags: [smb, smb compression, smb 3.1.1, fileserver, netwerkverkeer, compressie, robocopy, share, prestaties, bandbreedte, bestandsdelen, windows server]
wp: [B1-K2-W1, B1-K2-W2]
related: [fileserver-agdlp-smbshare, windows-server-dhcp-policy-pxe-uefi-bios-opties, windows-server-ad-gpo-backup-restore-powershell, gpo-beheer-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sinds Windows Server 2022 en Windows 11 ondersteunt SMB 3.1.1 **SMB-compressie**. Daarbij worden bestanden tijdens de overdracht over het netwerk automatisch gecomprimeerd door de verzender en direct weer uitgepakt door de ontvanger. Dit bespaart veel bandbreedte en verkort de kopieertijd op 1 GbE-, Wi-Fi- of WAN-verbindingen, vooral bij goed comprimeerbare bestanden zoals onbewerkte logbestanden, virtual machine-images (`.vhdx`), back-updumps en CAD-bestanden.

Windows gebruikt standaard slimme sampling: na de eerste 524 MB van een bestand controleert SMB of de gegevens daadwerkelijk goed comprimeerbaar zijn. Reeds gecomprimeerde bestanden (zoals `.zip`, `.mp4` of `.jpg`) worden dan automatisch zonder compressie doorgestuurd om onnodig CPU-gebruik te voorkomen.

| Configuratieniveau | Commando / Parameter | Gedrag |
| --- | --- | --- |
| Per SMB-share | `Set-SmbShare -CompressData $true` | Server vraagt compressie aan voor alle SMB 3.1.1-clients op deze share |
| Per SMB-server (globaal) | `Set-SmbServerConfiguration -RequestCompression $true` | Server vraagt compressie aan op alle shares |
| Per client (Robocopy) | `robocopy bron doel /compress` | Client vraagt compressie aan voor een specifieke kopieertaak |
| Per netwerkkoppeling | `net use Z: \\server\share /requestcompression:yes` | Client vraagt compressie aan voor een gekoppelde schijf |
| Globaal uitschakelen | `Set-SmbServerConfiguration -DisableCompression $true` | Blokkeert SMB-compressie op serverniveau |

## Stappenplan

Controleer eerst de huidige SMB-serverinstellingen en de compressiestatus van een bestaande share.

```powershell safe
Get-SmbServerConfiguration | Select-Object EnableSMB2Protocol, DisableCompression, RequestCompression
Get-SmbShare -Name "VM-Images" | Select-Object Name, Path, CompressData, EncryptData
```

Schakel daarna SMB-compressie in op een specifieke share waar veel grote, comprimeerbare bestanden worden opgeslagen. Wil je SMB-compressie direct bij het aanmaken van een nieuwe share activeren, gebruik dan `New-SmbShare` met `-CompressData $true`.

```powershell change admin
# Compressie aanzetten op bestaande share
Set-SmbShare -Name "VM-Images" -CompressData $true -Force

# Zorg dat servercompressie niet globaal is geblokkeerd
Set-SmbServerConfiguration -DisableCompression $false -Force
```

Test de overdracht vervolgens vanaf een Windows 11-client of Windows Server 2022/2025-server met `robocopy /compress` of koppel de share met compressie-aanvraag.

```cmd
robocopy "C:\Temp\Logs" "\\SRV-DC01.contoso.local\VM-Images\Test" /compress /z /mt:4
```

## Voorbeeld

Onderstaande uitvoer toont het inschakelen op share `VM-Images` op `SRV-DC01` binnen `contoso.local` en het controleren van de SMB-verbinding tijdens overdracht.

```text output
PS C:\> Get-SmbShare -Name "VM-Images" | Select-Object Name, Path, CompressData

Name      Path           CompressData
----      ----           ------------
VM-Images D:\Shares\VMs          True

PS C:\> Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, Compressed

ServerName             ShareName Dialect Compressed
----------             --------- ------- ----------
SRV-DC01.contoso.local VM-Images 3.1.1         True
```

## Veelvoorkomende fouten

- **Verouderde SMB-client (geen SMB 3.1.1):** Windows 10 en Windows Server 2019 ondersteunen geen SMB-compressie. De verbinding valt dan stilzwijgend terug op ongecomprimeerd verkeer (`Compressed : False`).
- **Geen snelheidswinst bij reeds gecomprimeerde bestanden:** Bestanden zoals `.zip`, `.7z`, `.jpg` en `.mkv` zijn al gecomprimeerd. Meet de prestatiewinst altijd met tekst-, database- of ongecomprimeerde imagebestanden.
- **Hoge CPU-belasting op zware 10/25 GbE-links:** Op zeer snelle interne netwerken kan de CPU de bottleneck worden in plaats van de netwerkkaart. Schakel compressie daar alleen per geschikte share in en niet blind globaal.
- **Compressie geblokkeerd via beleid of register:** Controleer dat `DisableCompression` zowel op server- als clientzijde (`Get-SmbClientConfiguration`) op `False` staat.

## Controle achteraf

Verifieer op zowel server als client dat SMB 3.1.1 met compressie actief is en bekijk de prestatietellers voor gecomprimeerde bytes tijdens een testoverdracht.

```powershell safe
Get-SmbShare -Name "VM-Images" | Format-List Name, CompressData
Get-SmbClientConfiguration | Select-Object DisableCompression, RequestCompression
Get-Counter -Counter "\SMB Server Shares(_Total)\Compressed Bytes Sent/sec", "\SMB Server Shares(_Total)\Compressed Requests/sec"
```

Wanneer `Compressed` op `True` staat in `Get-SmbConnection` en de prestatietellers activiteit tonen bij het kopiëren van een comprimeerbaar testbestand, werkt SMB-compressie naar behoren.
