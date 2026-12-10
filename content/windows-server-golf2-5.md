---
id: windows-server-ad-fine-grained-lockout-audit
title: Active Directory Fine-Grained Password Policy en lockout-audit
category: windows-server
subcategory: Active Directory
description: Configureer afwijkend wachtwoord- en lockoutbeleid met Password Settings Objects (PSO) en spoor de bron van accountvergrendelingen op via de PDC Emulator.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, PowerShell, Security Event Log, PSO]
tags: [active directory, fgpp, pso, password settings object, account lockout, event id 4740, audit, wachtwoordbeleid, powershell, beveiliging, vergrendeling, ad-ds]
wp: [B1-K2-W2, P2-K1-W2]
related: [ad-gebruikers-groepen-powershell, gpo-beheer-powershell, ad-fsmo-rollen-netdom-ntdsutil, windows-server-ad-ou-verplaatsing-gpo-impact]
status: practice
errorcodes: []
source: Microsoft Learn - Fine-Grained Password Policies | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/adac/introduction-to-active-directory-administrative-center-enhancements--level-100- | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Fine-Grained Password Policies (FGPP) wanneer specifieke groepen — zoals beheerders of serviceaccounts — een strenger of afwijkend wachtwoord- en vergrendelingsbeleid nodig hebben dan de Default Domain Policy. Combineer dit met gerichte lockout-auditing om snel te achterhalen welk apparaat een account vergrendelt.

## Belangrijkste PSO-parameters en auditpunten

Een Password Settings Object (PSO) wordt opgeslagen in de container `CN=Password Settings Container,CN=System` en koppelt rechtstreeks aan gebruikers of globale beveiligingsgroepen, nooit aan een OU.

| Onderdeel | Waarde / Gedrag | Toelichting |
| :--- | :--- | :--- |
| `Precedence` | Geheel getal (lager = hogere prioriteit) | Bepaalt welke PSO wint als een gebruiker onder meerdere PSO's valt |
| `LockoutThreshold` | Bijvoorbeeld `5` pogingen | Aantal mislukte aanmeldingen voor vergrendeling |
| `LockoutObservationWindow` | Bijvoorbeeld `00:15:00` | Tijdvenster waarin mislukte pogingen worden opgeteld |
| `LockoutDuration` | Bijvoorbeeld `00:30:00` | Duur van de vergrendeling (`00:00:00` = handmatig ontgrendelen) |
| Event ID `4740` | Security-logboek op PDC Emulator | Bevat de naam van de werkstation- of serverbron (`Caller Computer Name`) |
| Event ID `4771` / `4625` | Security-logboek op authentiserende DC | Toont mislukte Kerberos- of NTLM-aanmeldpogingen met foutcode |

> [!VERIFIEER] Voor het aanmaken van PSO's is minimaal domeinfunctionaliteitsniveau Windows Server 2008 vereist en zijn Domain Admins-rechten nodig. Voor Event ID `4740` moet *Audit User Account Management* ingeschakeld zijn in de Default Domain Controllers Policy.

## PSO aanmaken en koppelen via PowerShell

Maak een strengere PSO aan voor beheerders en koppel deze aan een globale beveiligingsgroep.

```powershell change admin
New-ADFineGrainedPasswordPolicy -Name "PSO-Beheerders" `
  -Precedence 10 `
  -MinPasswordLength 16 `
  -ComplexityEnabled $true `
  -PasswordHistoryCount 24 `
  -MaxPasswordAge "90.00:00:00" `
  -MinPasswordAge "1.00:00:00" `
  -LockoutThreshold 5 `
  -LockoutObservationWindow "00:15:00" `
  -LockoutDuration "00:30:00" `
  -ReversibleEncryptionEnabled $false

Add-ADFineGrainedPasswordPolicySubject -Identity "PSO-Beheerders" `
  -Subjects "GG-IT-Beheerders"
```

Alle PSO's en hun voorrang bekijken (alleen lezen):

```powershell safe
Get-ADFineGrainedPasswordPolicy -Filter * |
  Select-Object Name, Precedence, MinPasswordLength, MaxPasswordAge, LockoutThreshold
```

Een PSO die niet meer nodig is verwijderen (de gekoppelde accounts vallen dan terug op de volgende PSO of het domeinbeleid):

```powershell danger admin
Remove-ADFineGrainedPasswordPolicy -Identity "PSO-Beheerders" -Confirm
```

## Lockouts opsporen op de PDC Emulator

Zoek eerst welke Domain Controller de PDC Emulator-rol bezit, controleer het effectieve beleid van het account en lees Event ID `4740` uit.

```powershell safe
$pdc = (Get-ADDomain).PDCEmulator
Get-ADUserResultantPasswordPolicy -Identity "adm.jansen"
Search-ADAccount -LockedOut | Select-Object Name, SamAccountName, LockedOut

Get-WinEvent -ComputerName $pdc -FilterHashtable @{
  LogName = 'Security'
  Id      = 4740
} -MaxEvents 5 | Select-Object TimeCreated,
  @{n='Account'; e={$_.Properties[0].Value}},
  @{n='BronComputer'; e={$_.Properties[1].Value}}
```

## Voorbeeld

Uitvoer op `DC-01.contoso.local` (`10.20.10.5`) bij controle van een vergrendeld beheerdersaccount:

```text output
DistinguishedName         : CN=PSO-Beheerders,CN=Password Settings Container,CN=System,DC=contoso,DC=local
LockoutDuration           : 00:30:00
LockoutObservationWindow  : 00:15:00
LockoutThreshold          : 5
MinPasswordLength         : 16
Name                      : PSO-Beheerders
Precedence                : 10

TimeCreated          Account     BronComputer
-----------          -------     ------------
02-12-2026 09:14:22  adm.jansen  SRV-01
02-12-2026 08:41:09  adm.jansen  SRV-01
```

De bron `SRV-01` wijst meestal op een verouderde geplande taak, een Windows-service of een actieve RDP-sessie met een oud wachtwoord.

## Veelvoorkomende fouten

- **PSO proberen te koppelen aan een OU**: een PSO werkt alleen op gebruikers of globale beveiligingsgroepen, waardoor een OU-structuur geen direct bereik biedt.
- **Verkeerde `Precedence`-waarde kiezen**: een lager getal krijgt voorrang; een beheerdersbeleid met `Precedence 50` verliest dus van een testbeleid met `Precedence 20`. Een PSO die direct aan de gebruiker is gekoppeld gaat bovendien voor op een PSO via een groep.
- **PSO heeft geen effect**: de gebruiker zit niet (direct of via een globale groep) in de subjects. Controleer met `Get-ADUserResultantPasswordPolicy`.
- **Korte maximale wachtwoordleeftijd voor serviceaccounts**: applicaties stoppen als niemand het wachtwoord bijwerkt; gebruik voor services bij voorkeur group Managed Service Accounts (gMSA).
- **Event ID `4740` op de verkeerde DC zoeken**: accountvergrendelingen worden altijd geregistreerd op de PDC Emulator, niet op een willekeurige andere Domain Controller.
- **Direct ontgrendelen zonder bronanalyse**: als een service of mobiel apparaat een oud wachtwoord blijft aanbieden, vergrendelt het account binnen enkele minuten opnieuw.

## Controle achteraf

Verifieer het toegepaste beleid en de actuele status na het oplossen van de oorzaak en het ontgrendelen (`Unlock-ADAccount`):

```powershell safe
Get-ADFineGrainedPasswordPolicy -Identity "PSO-Beheerders" |
  Select-Object Name, Precedence, LockoutThreshold, LockoutDuration, AppliesTo
Get-ADUser -Identity "adm.jansen" -Properties LockedOut, BadPwdCount, LastBadPasswordAttempt |
  Select-Object SamAccountName, LockedOut, BadPwdCount, LastBadPasswordAttempt
```

Controleer ook met `Get-ADUserResultantPasswordPolicy` dat een testaccount in de groep de PSO krijgt en een testaccount buiten de groep nog het domeinbeleid.
---
id: windows-server-ad-ou-verplaatsing-gpo-impact
title: OU-verplaatsing in Active Directory en GPO-impact analyseren
category: windows-server
subcategory: Active Directory
description: Analyseer vooraf welke Group Policy Objects wijzigen bij het verplaatsen van een gebruiker of computer naar een andere OU en controleer het resultaat met RSoP.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, Group Policy, PowerShell, RSoP]
tags: [active directory, ou verplaatsen, move-adobject, gpo impact, group policy, gpresult, loopback processing, block inheritance, enforced, beleid, rsop, windows server]
wp: [B1-K2-W2, P2-K1-W2]
related: [gpo-beheer-powershell, ad-gebruikers-groepen-powershell, windows-server-ad-fine-grained-lockout-audit, windows-server-ad-computeraccounts-vooraf-aanmaken-prestaged]
status: practice
errorcodes: []
source: Microsoft Learn - Group Policy Overview | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure voordat je gebruikers- of computeraccounts verplaatst naar een andere Organizational Unit (OU). Een OU-verplaatsing wijzigt direct welke Group Policy Objects (GPO's) van toepassing zijn, wat onbedoeld toegang, netwerkschijven, firewalls of beveiligingsinstellingen kan veranderen.

## Factoren die de GPO-impact bepalen

Windows verwerkt GPO's in de volgorde LSDOU (Local, Site, Domain, OU), waarbij latere instellingen eerdere waarden overschrijven tenzij uitzonderingen actief zijn.

| Factor | Effect bij OU-verplaatsing | Controlepunt |
| :--- | :--- | :--- |
| OU-koppelingen | Oude OU-GPO's vervallen, nieuwe OU-GPO's worden actief | Vergelijk geerfde GPO-lijsten van bron- en doel-OU |
| `Block Inheritance` | Doel-OU negeert bovenliggende niet-afgedwongen GPO's | Controleer `GpoInheritanceBlocked` op de doel-OU |
| `Enforced` | Bovenliggende afgedwongen GPO blijft altijd gelden | Let op `Enforced: True` in `Get-GPInheritance` |
| Security- en WMI-filters | GPO in doel-OU geldt mogelijk niet voor het verplaatste object | Controleer groepslidmaatschap en OS-filter |
| Loopback Processing | Computer-OU bepaalt of overschrijft gebruikers-GPO's | Vooral relevant bij RDS-, VDI- en kiosk-OU's |

> [!VERIFIEER] Standaard beleidsinstellingen (*managed policies*) worden bij het verlaten van een GPO netjes verwijderd, maar oudere ADM-registeraanpassingen (*tattooed settings*) of bepaalde Group Policy Preferences blijven staan als *Remove this item when it is no longer applied* niet is aangevinkt.

## Impact vooraf inventariseren en object verplaatsen

Vergelijk eerst de overgeerfde GPO's van de bron- en doel-OU voordat je het object verplaatst.

```powershell safe
$bronOU = "OU=Verkoop,OU=Werkstations,DC=contoso,DC=local"
$doelOU = "OU=Financien,OU=Werkstations,DC=contoso,DC=local"

(Get-GPInheritance -Target $bronOU).InheritedGpoLinks |
  Select-Object DisplayName, Order, Enabled, Enforced
(Get-GPInheritance -Target $doelOU).InheritedGpoLinks |
  Select-Object DisplayName, Order, Enabled, Enforced
```

Verplaats daarna het computeraccount en forceer op afstand een beleidsverversing.

```powershell change admin
$computer = Get-ADComputer -Identity "PC-FIN-04"
Move-ADObject -Identity $computer.DistinguishedName `
  -TargetPath "OU=Financien,OU=Werkstations,DC=contoso,DC=local"

Invoke-GPUpdate -Computer "PC-FIN-04" -RandomDelayInMinutes 0 -Force
```

## Voorbeeld

Uitvoer van `Get-GPInheritance` op `DC-01.contoso.local` voor de doel-OU gevolgd door een verkorte `gpresult /r` controle op `PC-FIN-04`:

```text output
DisplayName                 Order Enabled Enforced
-----------                 ----- ------- --------
GPO-Financien-AppLocker         1    True    False
GPO-Werkstations-BitLocker      2    True    False
GPO-Basis-Firewall              3    True     True

COMPUTER SETTINGS
-----------------
    CN=PC-FIN-04,OU=Financien,OU=Werkstations,DC=contoso,DC=local
    Applied Group Policy Objects
    -----------------------------
        GPO-Financien-AppLocker
        GPO-Werkstations-BitLocker
        GPO-Basis-Firewall
        Default Domain Policy
```

## Veelvoorkomende fouten

- **Beveiliging tegen onbedoeld verwijderen blokkeert de verplaatsing**: als `ProtectFromAccidentalDeletion` op het object of de bron-OU aanstaat, faalt `Move-ADObject` met *Access is denied*.
- **Vergeten dat sommige GPO's een herstart of nieuwe aanmelding vereisen**: software-installatie, mapomleiding en bepaalde computerbeveiligingsinstellingen worden pas volledig toegepast na een herstart.
- **Loopback Processing over het hoofd zien**: een gebruiker die inlogt op een verplaatste RDS-server krijgt in *Replace*-modus opeens volledig andere gebruikersinstellingen.
- **Security Filtering niet bijwerken**: het object staat wel in de nieuwe OU, maar een gekoppelde GPO wordt overgeslagen omdat het account niet lid is van de vereiste beveiligingsgroep.

## Controle achteraf

Genereer een volledig Resultant Set of Policy (RSoP)-rapport of controleer het operationele Group Policy-logboek op fouten:

```powershell safe
Get-GPResultantSetOfPolicy -Computer "PC-FIN-04" -ReportType Html -Path "C:\Temp\rsop-pc-fin-04.html"
Get-WinEvent -ComputerName "PC-FIN-04" -LogName "Microsoft-Windows-GroupPolicy/Operational" -MaxEvents 10 |
  Select-Object TimeCreated, Id, LevelDisplayName, Message
```
---
id: windows-server-ad-computeraccounts-vooraf-aanmaken-prestaged
title: Computeraccounts vooraf aanmaken (pre-staging) in Active Directory
category: windows-server
subcategory: Active Directory
description: Maak computeraccounts vooraf aan in de juiste OU met gecontroleerde join-delegatie zodat nieuwe servers en werkstations direct het juiste beleid ontvangen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, PowerShell, Domain Join, Delegatie]
tags: [active directory, computeraccount, pre-staging, prestaged, new-adcomputer, domain join, ou, delegatie, beveiliging, wds, mdt, windows server]
wp: [B1-K2-W2, B1-K2-W1, P2-K1-W2]
related: [ad-gebruikers-groepen-powershell, windows-server-ad-ou-verplaatsing-gpo-impact, gpo-beheer-powershell, ad-replicatie-repadmin-dcdiag]
status: practice
errorcodes: []
source: Microsoft Learn - New-ADComputer | https://learn.microsoft.com/en-us/powershell/module/activedirectory/new-adcomputer | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik pre-staging wanneer je wilt dat nieuwe servers of werkstations direct tijdens de domain join in de juiste OU terechtkomen in plaats van de standaardcontainer `CN=Computers`. Zo zijn vanaf de eerste opstart direct de juiste GPO's, certificaten en naamgevingsconventies van kracht.

## Belangrijke eigenschappen bij pre-staging

Met `New-ADComputer` leg je vooraf naam, locatie, omschrijving en beheergegevens vast in Active Directory.

| Parameter / Eigenschap | Doel | Praktijkvoorbeeld |
| :--- | :--- | :--- |
| `Name` en `SamAccountName` | Unieke computernaam (max. 15 tekens voor NetBIOS) | `SRV-APP-02` |
| `Path` | Distinguished Name van de doel-OU | `OU=AppServers,OU=Servers,DC=contoso,DC=local` |
| `Description` | Documentatie over functie, locatie of eigenaar | `Applicatieserver ERP - Rack B2` |
| `Enabled` | Accountstatus voor de join | `$true` |
| Join-delegatie / eigenaar | Wie het vooraf gemaakte account mag hergebruiken | Beheerder of gedelegeerde helpdeskgroep |

> [!VERIFIEER] Sinds de Windows-beveiligingshardening rond CVE-2022-38042 (KB5020276) mag een niet-beheerder standaard geen domain join uitvoeren op een bestaand computeraccount dat door een ander account is aangemaakt. Geef daarom expliciet de juiste eigenaar of gebruik het gedelegeerde join-account om het computeraccount aan te maken.

## Computeraccounts vooraf aanmaken via PowerShell

Maak een los computeraccount aan of verwerk een CSV-bestand voor een uitrol van meerdere werkstations.

```powershell change admin
New-ADComputer -Name "SRV-APP-02" `
  -SamAccountName "SRV-APP-02" `
  -Path "OU=AppServers,OU=Servers,DC=contoso,DC=local" `
  -Description "Applicatieserver ERP - Datacenter A" `
  -Enabled $true
```

Voor een batch-uitrol op basis van een CSV met de kolommen `Name`, `OU` en `Description`:

```powershell change admin
Import-Csv -Path "C:\Temp\nieuwe-computers.csv" | ForEach-Object {
  New-ADComputer -Name $_.Name `
    -SamAccountName $_.Name `
    -Path $_.OU `
    -Description $_.Description `
    -Enabled $true
}
```

Controleer indien een gedelegeerd account de domain join uitvoert het eigenaarschap op het nieuwe object met `Get-Acl` en `Set-Acl` op de `AD:`-drive, of laat het gedelegeerde account de pre-staging zelf uitvoeren.

## Voorbeeld

Uitvoer op `DC-01.contoso.local` na het vooraf aanmaken van `SRV-APP-02` en `WKS-BALIE-01` (nog voor de daadwerkelijke domain join):

```text output
Name         Enabled DistinguishedName                                           OperatingSystem
----         ------- -----------------                                           ---------------
SRV-APP-02      True CN=SRV-APP-02,OU=AppServers,OU=Servers,DC=contoso,DC=local
WKS-BALIE-01    True CN=WKS-BALIE-01,OU=Balie,OU=Werkstations,DC=contoso,DC=local
```

Zodra de machines zijn gejoind en opgestart, vult Active Directory automatisch de velden `OperatingSystem` en `DNSHostName` aan.

## Veelvoorkomende fouten

- **Foutmelding *Access is denied* bij domain join op een prestaged account**: veroorzaakt door de KB5020276-beveiligingscontrole wanneer de maker van het account afwijkt van de gebruiker die de computer aan het domein toevoegt.
- **Typefout in de computernaam op de client**: als de client tijdens de join een andere naam gebruikt dan vooraf aangemaakt, ontstaat er een nieuw computeraccount in `CN=Computers`.
- **Replicatievertraging tussen Domain Controllers**: wanneer je het account op `DC-01` aanmaakt en de client direct tegen `DC-02` probeert te joinen, kan het object nog niet gerepliceerd zijn.
- **NetBIOS-naam langer dan 15 tekens**: `SamAccountName` wordt afgekapt of geweigerd, wat tot naamconflicten leidt bij genummerde werkstations.

## Controle achteraf

Verifieer na de domain join of het apparaat daadwerkelijk aan het vooraf aangemaakte account in de doel-OU gekoppeld is:

```powershell safe
Get-ADComputer -Identity "SRV-APP-02" -Properties DNSHostName, OperatingSystem, OperatingSystemVersion, whenChanged |
  Select-Object Name, DistinguishedName, DNSHostName, OperatingSystem, whenChanged
```
---
id: windows-server-dns-conditional-forwarder-ad-geintegreerd
title: AD-geintegreerde DNS Conditional Forwarder configureren
category: windows-server
subcategory: DNS
description: Stuur DNS-aanvragen voor specifieke partner- of zusterdomeinen gericht door naar aangewezen DNS-servers en repliceer deze configuratie automatisch via Active Directory.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows DNS, Active Directory, PowerShell, Replicatie]
tags: [dns, conditional forwarder, ad-integrated, active directory, replicatie, forest, domaindnszones, forestdnszones, add-dnsserverconditionalforwarderzone, name resolution, windows server, resolve-dnsname]
wp: [B1-K2-W2, P2-K1-W2]
related: [dns-server-zones-records, ad-replicatie-repadmin-dcdiag, ad-ds-forest-installeren, windows-server-dhcp-mac-filter-allow-deny-lijsten]
status: practice
errorcodes: []
source: Microsoft Learn - Add-DnsServerConditionalForwarderZone | https://learn.microsoft.com/en-us/powershell/module/dnsserver/add-dnsserverconditionalforwarderzone | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik een AD-geintegreerde Conditional Forwarder wanneer clients in jouw domein namen uit een specifiek ander domein (zoals een zusterbedrijf, VPN-partner of Azure Private DNS Resolver) moeten opzoeken via specifieke DNS-servers. Door de forwarder in Active Directory op te slaan, wordt deze automatisch naar alle relevante Domain Controllers gerepliceerd.

## Replicatiescopes en aandachtspunten

Kies de juiste replicatiescope zodat alle benodigde DNS-servers de forwarder ontvangen zonder onnodige replicatiebelasting.

| Parameter / Optie | Mogelijke waarden | Gebruikssituatie |
| :--- | :--- | :--- |
| `-ReplicationScope Forest` | `ForestDnsZones` | Alle DNS-servers op DC's in het volledige AD-forest |
| `-ReplicationScope Domain` | `DomainDnsZones` | Alle DNS-servers op DC's binnen het huidige AD-domein |
| `-ReplicationScope Legacy` | Domeinpartitie | Alleen nodig voor zeer oude omgevingen (niet aanbevolen) |
| `-MasterServers` | Een of meer IPv4/IPv6-adressen | Doel-DNS-servers; geef bij voorkeur minimaal twee IP-adressen op |
| `-ForwarderTimeout` | Standaard `5` seconden | Wachttijd voordat de server naar de volgende master doorschakelt |

> [!VERIFIEER] De parameter `-ReplicationScope` werkt uitsluitend wanneer de DNS-server op een Domain Controller draait. Op een standalone DNS-server kun je alleen een lokale (niet-AD-geintegreerde) conditional forwarder aanmaken.

## Conditional Forwarder aanmaken en wijzigen via PowerShell

Maak op een Domain Controller een AD-geintegreerde conditional forwarder aan voor `partner.local` met twee redundante doel-DNS-servers.

```powershell change admin
Add-DnsServerConditionalForwarderZone -Name "partner.local" `
  -MasterServers 10.20.99.10, 10.20.99.11 `
  -ReplicationScope "Forest" `
  -ForwarderTimeout 5
```

Als de IP-adressen van de doel-DNS-servers later wijzigen, werk je de lijst centraal bij:

```powershell change admin
Set-DnsServerConditionalForwarderZone -Name "partner.local" `
  -MasterServers 10.20.99.10, 10.20.99.12 `
  -UseRecursion $false
```

## Voorbeeld

Uitvoer op `DC-01.contoso.local` (`10.20.10.5`) bij het controleren van de forwarder en een naamresolutietest naar `app01.partner.local`:

```text output
ZoneName      ZoneType  IsDsIntegrated ReplicationScope MasterServers
--------      --------  -------------- ---------------- -------------
partner.local Forwarder           True           Forest {10.20.99.10, 10.20.99.11}

Name                Type TTL Section IPAddress
----                ---- --- ------- ---------
app01.partner.local A    300 Answer  10.20.99.45
```

## Veelvoorkomende fouten

- **Firewall blokkeert DNS-verkeer naar het doeldomein**: vergeet niet om zowel UDP poort `53` als TCP poort `53` (voor grotere antwoorden en DNSSEC) tussen alle lokale DNS-servers en de masterservers open te zetten.
- **Onjuiste replicatiescope gekozen**: bij gebruik van `Domain` in plaats van `Forest` kunnen child-domeinen in hetzelfde forest het partnerdomein niet resolven.
- **Slechts een enkel IP-adres bij `MasterServers`**: als die ene externe DNS-server in onderhoud gaat, valt alle naamresolutie voor dat domein uit.
- **Bestaande stub-zone of secundaire zone met dezelfde naam**: Windows DNS staat geen conditional forwarder toe als er al een andere zone voor exact dezelfde domeinnaam bestaat.

## Controle achteraf

Controleer op een tweede Domain Controller of de forwarder goed is gerepliceerd en test de naamresolutie direct tegen die server:

```powershell safe
Get-DnsServerZone -ComputerName "DC-02.contoso.local" -Name "partner.local" |
  Select-Object ZoneName, ZoneType, IsDsIntegrated, ReplicationScope, MasterServers
Resolve-DnsName -Name "app01.partner.local" -Server "10.20.10.6"
```
---
id: windows-server-dhcp-mac-filter-allow-deny-lijsten
title: DHCP MAC-adresfiltering met Allow- en Deny-lijsten beheren
category: windows-server
subcategory: DHCP
description: Beheer toegang tot IPv4-leases op Windows DHCP Server via Allow- en Deny-lijsten op basis van MAC-adressen en houd rekening met failover-synchronisatie.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows DHCP, PowerShell, IPv4, Netwerkbeveiliging]
tags: [dhcp, mac filtering, allow list, deny list, mac-adres, add-dhcpserverv4filter, set-dhcpserverv4filterlist, ipv4, toegangscontrole, dhcp server, netwerkbeheer, windows server]
wp: [B1-K2-W2, P2-K1-W2]
related: [dhcp-scope-beheren, windows-server-dns-conditional-forwarder-ad-geintegreerd, dns-server-zones-records, windows-server-ad-computeraccounts-vooraf-aanmaken-prestaged]
status: practice
errorcodes: []
source: Microsoft Learn - Add-DhcpServerv4Filter | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/add-dhcpserverv4filter | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik DHCP MAC-adresfiltering wanneer je op een Windows IPv4 DHCP-server gericht wilt bepalen welke netwerkadapters een IP-adres mogen ontvangen (`Allow`) of juist expliciet geweigerd moeten worden (`Deny`). Dit is handig in kleinere beheernetwerken, test-VLAN's of voor het snel blokkeren van een storend apparaat.

## Werking van Allow- en Deny-lijsten

DHCP-filters gelden altijd op IPv4-serverniveau voor alle scopes op die DHCP-server samen, niet per losse scope.

| Configuratie | Gedrag bij DHCPDISCOVER | Typisch gebruik |
| :--- | :--- | :--- |
| Alleen `Deny` ingeschakeld | Alle clients krijgen een lease, behalve adressen op de Deny-lijst | Specifieke defecte of ongewenste apparaten uitsluiten |
| Alleen `Allow` ingeschakeld | Alleen adressen op de Allow-lijst krijgen een lease | Gesloten beheer- of labnetwerk met bekende apparaten |
| `Allow` en `Deny` beide actief | Client moet op `Allow` staan en niet op `Deny` (`Deny` wint altijd) | Tijdelijk blokkeren van een eerder toegestaan apparaat |
| Wildcards (`*`) | Voorvoegsel zoals `00-15-5d-*` matcht hele fabrikantreeks (OUI) | Hele groep apparaten van een leverancier toelaten of weigeren |

> [!VERIFIEER] Windows DHCP Failover repliceert scopes en leases tussen partner-servers, maar repliceert IPv4 MAC-filterlijsten NIET automatisch. Synchroniseer wijzigingen in Allow- en Deny-lijsten daarom altijd handmatig of via een PowerShell-script naar de partner-DHCP-server.

## Filters toevoegen en lijsten inschakelen via PowerShell

Voeg eerst de gewenste MAC-adressen toe voordat je een Allow-lijst activeert, zodat bekende clients hun IP-adres behouden.

```powershell change admin
Add-DhcpServerv4Filter -ComputerName "SRV-01.contoso.local" `
  -List Allow `
  -MacAddress "00-15-5D-10-20-01" `
  -Description "WKS-BALIE-01 Ethernet"

Add-DhcpServerv4Filter -ComputerName "SRV-01.contoso.local" `
  -List Deny `
  -MacAddress "AA-BB-CC-11-22-33" `
  -Description "Onbekende prive-laptop geblokkeerd"

Set-DhcpServerv4FilterList -ComputerName "SRV-01.contoso.local" `
  -Allow $false `
  -Deny $true
```

Synchroniseer bij een DHCP Failover-opstelling de volledige filterlijst direct naar de partner-server `SRV-02.contoso.local`:

```powershell change admin
Get-DhcpServerv4Filter -ComputerName "SRV-01.contoso.local" | ForEach-Object {
  Add-DhcpServerv4Filter -ComputerName "SRV-02.contoso.local" `
    -List $_.List `
    -MacAddress $_.MacAddress `
    -Description $_.Description `
    -Force
}
```

## Voorbeeld

Uitvoer op `SRV-01.contoso.local` (`10.20.10.5`) van de actieve filterstatus en geregistreerde MAC-adressen:

```text output
Allow : False
Deny  : True

MacAddress        List  Description
----------        ----  -----------
00-15-5d-10-20-01 Allow WKS-BALIE-01 Ethernet
aa-bb-cc-11-22-33 Deny  Onbekende prive-laptop geblokkeerd
```

## Veelvoorkomende fouten

- **Allow-lijst te vroeg inschakelen**: als je `-Allow $true` aanzet voordat bestaande apparaten op de lijst staan, kunnen alle niet-vermelde clients geen IP-adres meer vernieuwen.
- **Vergeten dat filters niet meerepliceren bij DHCP Failover**: een apparaat dat op `SRV-01` op de Deny-lijst staat, krijgt alsnog een IP-adres van `SRV-02` als de filterlijst daar ontbreekt.
- **MAC-filtering zien als volwaardige netwerkbeveiliging**: een aanvaller kan een MAC-adres eenvoudig spoofen of handmatig een statisch IP-adres instellen; voor echte toegangscontrole is `802.1X` op de switch nodig.
- **Geen rekening houden met MAC-adresrandomisatie**: smartphones en moderne laptops genereren vaak willekeurige MAC-adressen per Wi-Fi-netwerk, waardoor een Allow-lijst snel beheerintensief wordt.

## Controle achteraf

Controleer de status op alle DHCP-servers en inspecteer het DHCP-auditlogboek op geweigerde verzoeken (gebeurteniscode `31` of `32` in het dagelijkse tekstlog):

```powershell safe
Get-DhcpServerv4FilterList -ComputerName "SRV-01.contoso.local"
Get-DhcpServerv4Filter -ComputerName "SRV-01.contoso.local"
Select-String -Path "C:\Windows\System32\dhcp\DhcpSrvLog-*.log" -Pattern "Denied" |
  Select-Object -Last 10
```
