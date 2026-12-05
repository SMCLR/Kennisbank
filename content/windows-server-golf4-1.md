---
id: windows-server-ad-kerberos-encryption-aes-rc4-audit
title: Kerberos-encryptietypen (AES vs. RC4) auditen en uitharden in Active Directory
category: windows-server
subcategory: Active Directory
description: Auditeer het gebruik van verouderde RC4-encryptie in Active Directory en schakel veilig over op AES128 en AES256 voor Kerberos-authenticatie.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, Kerberos, PowerShell, Group Policy, Event Viewer]
tags: [kerberos, aes256, aes128, rc4, encryptie, active-directory, security-audit, event-4768, event-4769, msds-supportedencryptiontypes, hardening, kerberoasting]
wp: [B1-K2-W2, P2-K1-W2]
related: [ad-gebruikers-groepen-powershell, ad-replicatie-repadmin-dcdiag, gpo-beheer-powershell, windows-server-ad-ou-delegatie-wachtwoordreset-helpdesk]
status: practice
errorcodes: []
source: Microsoft Learn Kerberos Authentication Overview | https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-authentication-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je in Active Directory wilt inventariseren welke gebruikers, serviceaccounts en computers nog de zwakke RC4-HMAC-encryptie voor Kerberos gebruiken. RC4-tickets zijn kwetsbaar voor offline wachtwoordaanvallen zoals Kerberoasting. Door eerst te auditen voorkom je uitval van applicaties voordat je AES128 en AES256 afdwingt.

## Overzicht van msDS-SupportedEncryptionTypes en Event-codes

Active Directory slaat per account de ondersteunde Kerberos-encryptietypen op in het attribuut `msDS-SupportedEncryptionTypes` als een decimale bitmask. In het Security-logboek van de Domain Controller verschijnen bij TGT-aanvragen (Event ID `4768`) en TGS-aanvragen (Event ID `4769`) de bijbehorende hexadecimale encryptiecodes.

| Bitmask (decimaal) | Encryptietypen | Event-code (hex) | Advies |
| --- | --- | --- | --- |
| `0` of leeg | Domeinstandaard (afhankelijk van OS/patchniveau) | n.v.t. | Expliciet instellen voor serviceaccounts |
| `4` | Alleen RC4-HMAC | `0x17` | Uitfaseren, gevoelig voor Kerberoasting |
| `8` | Alleen AES128-HMAC-SHA1 | `0x11` | Veilig, meestal combineren met AES256 |
| `16` | Alleen AES256-HMAC-SHA1 | `0x12` | Aanbevolen voor moderne omgevingen |
| `24` | AES128 + AES256 (`8 + 16`) | `0x11` / `0x12` | Beste standaard voor AD-accounts |
| `28` | RC4 + AES128 + AES256 (`4 + 8 + 16`) | `0x17` / `0x11` / `0x12` | Alleen tijdelijk tijdens migratie |

## Stap 1: Accounts en SPN-serviceaccounts inventariseren

Controleer eerst welke gebruikersaccounts met een Service Principal Name (SPN) nog geen AES-ondersteuning hebben ingesteld.

```powershell safe
Get-ADUser -Filter { ServicePrincipalName -like "*" } -Properties ServicePrincipalName, msDS-SupportedEncryptionTypes |
    Select-Object SamAccountName, Enabled, msDS-SupportedEncryptionTypes,
        @{ Name = 'SPNCount'; Expression = { $_.ServicePrincipalName.Count } } |
    Format-Table -AutoSize
```

## Stap 2: Live RC4-ticketuitgifte auditen op de Domain Controller

Zoek in het Security-logboek op elke Domain Controller naar Event ID `4768` en `4769` waarbij `TicketEncryptionType` gelijk is aan `0x17` (RC4).

```powershell safe admin
$Filter = @{
    LogName   = 'Security'
    ID        = 4768, 4769
    StartTime = (Get-Date).AddDays(-7)
}

Get-WinEvent -FilterHashtable $Filter -ErrorAction SilentlyContinue | ForEach-Object {
    $Xml = [xml]$_.ToXml()
    $Data = @{}
    foreach ($Node in $Xml.Event.EventData.Data) {
        $Data[$Node.Name] = $Node.'#text'
    }
    if ($Data['TicketEncryptionType'] -eq '0x17') {
        [PSCustomObject]@{
            Tijdstip = $_.TimeCreated
            EventID  = $_.Id
            Account  = $Data['TargetUserName']
            Service  = $Data['ServiceName']
            ClientIP = $Data['IpAddress']
            EncType  = $Data['TicketEncryptionType']
        }
    }
} | Select-Object -First 25 | Format-Table -AutoSize
```

## Stap 3: Account omzetten naar AES128 en AES256

Nadat je hebt geverifieerd dat de applicatie AES ondersteunt, stel je waarde `24` (AES128 + AES256) in op het serviceaccount en reset je het wachtwoord zodat Active Directory nieuwe AES-sleutels genereert.

```powershell change admin
Set-ADUser -Identity "svc_sql" -KerberosEncryptionType AES128, AES256
```

> [!VERIFIEER] Sinds de Windows Server-beveiligingsupdates van november 2022 (CVE-2022-37966) en op Windows Server 2025 is AES standaard leidend voor accounts zonder expliciete `msDS-SupportedEncryptionTypes`-waarde. Controleer de registerwaarde `DefaultDomainSupportedEncTypes` onder `HKLM\SYSTEM\CurrentControlSet\Services\Kdc` en test oude applicaties in een test-OU voordat je RC4 domeinbreed uitschakelt via Group Policy (`Network security: Configure encryption types allowed for Kerberos`).

## Voorbeeld

Resultaat van de audit op Domain Controller `DC-01.contoso.local` (`10.20.10.5`):

```text output
Tijdstip            EventID Account    Service             ClientIP       EncType
--------            ------- -------    -------             --------       -------
02-12-2026 08:14:22    4769 j.jansen   MSSQLSvc/SRV-01     ::ffff:10.20.10.42 0x17
02-12-2026 08:19:05    4769 svc_backup krbtgt              ::ffff:10.20.10.15 0x17
02-12-2026 09:02:11    4768 svc_legacy krbtgt              ::ffff:10.20.10.28 0x17
```

In dit overzicht blijkt dat `MSSQLSvc/SRV-01` nog RC4-tickets krijgt. Na het aanpassen van `svc_sql` naar `AES128, AES256` en een wachtwoordwijziging verschijnen nieuwe aanvragen met `0x12` (AES256).

## Veelvoorkomende fouten

- RC4 direct uitschakelen via de Default Domain Policy zonder eerst een week lang Event ID `4768` en `4769` te auditen op alle Domain Controllers, waardoor oudere Linux-koppelingen of NAS-apparaten niet meer kunnen aanmelden.
- Het attribuut `msDS-SupportedEncryptionTypes` wel aanpassen naar `24`, maar vergeten het wachtwoord van een oud serviceaccount opnieuw in te stellen waardoor er nog geen AES-sleutel in AD aanwezig is.
- Alleen op één Domain Controller auditen terwijl clients zich aanmelden op andere Domain Controllers in dezelfde of een andere AD-site.
- Denken dat een lege waarde (`0`) betekent dat het account helemaal geen encryptie ondersteunt; in werkelijkheid valt de KDC dan terug op de domeinstandaard.

## Controle achteraf

Controleer op het account of de juiste bitmask (`24`) actief is en bekijk op een werkstation met `klist` of nieuwe service-tickets nu met AES256 worden uitgegeven:

```powershell safe
Get-ADUser -Identity "svc_sql" -Properties msDS-SupportedEncryptionTypes |
    Select-Object SamAccountName, msDS-SupportedEncryptionTypes
klist
```
---
id: windows-server-ad-ou-delegatie-wachtwoordreset-helpdesk
title: Active Directory OU-delegatie instellen voor wachtwoordresets door de helpdesk
category: windows-server
subcategory: Active Directory
description: Geef helpdeskmedewerkers via OU-delegatie en AGDLP beperkte rechten om gebruikerswachtwoorden te resetten en accounts te ontgrendelen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, PowerShell, dsacls, RBAC]
tags: [ou-delegatie, delegation-of-control, wachtwoordreset, helpdesk, least-privilege, active-directory, dsacls, acl, rbac, unlock-account, agdlp, gebruikersbeheer]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [ad-gebruikers-groepen-powershell, fileserver-agdlp-smbshare, gpo-beheer-powershell, windows-server-ad-kerberos-encryption-aes-rc4-audit]
status: practice
errorcodes: []
source: Microsoft Learn Delegating Administration by Using OU Objects | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/delegating-administration-by-using-ou-objects | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik OU-delegatie wanneer de servicedesk of helpdesk wachtwoorden moet kunnen resetten en vergrendelde accounts moet kunnen ontgrendelen voor reguliere medewerkers, zonder dat zij lid worden van `Domain Admins` of `Account Operators`. Zo werk je strikt volgens het principe van least privilege.

## Benodigde AD-rechten voor wachtwoordbeheer

Voor een volledige maar veilige helpdesktaak op gebruikersobjecten binnen een specifieke Organizational Unit (OU) zijn drie gerichte rechten nodig:

| Helpdesktaak | AD-recht of eigenschap | Doelobject | Scope |
| --- | --- | --- | --- |
| Wachtwoord resetten | `Reset Password` (Extended Right `CA`) | `user` | Alleen onderliggende `user`-objecten |
| Wachtwoordwijziging forceren | `Read/Write pwdLastSet` (`RPWP`) | `user` | Alleen onderliggende `user`-objecten |
| Account ontgrendelen | `Read/Write lockoutTime` (`RPWP`) | `user` | Alleen onderliggende `user`-objecten |

## Stap 1: Beveiligingsgroepen aanmaken volgens AGDLP

Ken delegatierechten nooit rechtstreeks toe aan individuele gebruikersaccounts. Maak eerst een Global-groep voor de rol en een Domain Local-groep voor het recht op de OU aan.

```powershell change admin
New-ADGroup -Name "GG_Helpdesk" -GroupScope Global -GroupCategory Security -Path "OU=Groepen,DC=contoso,DC=local"
New-ADGroup -Name "DL_OU-Medewerkers_PwdReset" -GroupScope DomainLocal -GroupCategory Security -Path "OU=Groepen,DC=contoso,DC=local"
Add-ADGroupMember -Identity "DL_OU-Medewerkers_PwdReset" -Members "GG_Helpdesk"
Add-ADGroupMember -Identity "GG_Helpdesk" -Members "h.devries"
```

## Stap 2: Rechten delegeren op de OU met dsacls

Je kunt de rechten toekennen via de **Delegation of Control Wizard** in `Active Directory Users and Computers` (rechtermuisknop op de OU, **Delegate Control**), of reproduceerbaar via `dsacls.exe`. Met onderstaande commando's krijgt de Domain Local-groep uitsluitend rechten op `user`-objecten binnen `OU=Medewerkers,DC=contoso,DC=local`.

```powershell change admin
$TargetOU = "OU=Medewerkers,DC=contoso,DC=local"
$Group    = "CONTOSO\DL_OU-Medewerkers_PwdReset"

dsacls $TargetOU /I:S /G "${Group}:CA;Reset Password;user"
dsacls $TargetOU /I:S /G "${Group}:RPWP;pwdLastSet;user"
dsacls $TargetOU /I:S /G "${Group}:RPWP;lockoutTime;user"
```

De schakeloptie `/I:S` (Inherit Subobjects only) zorgt ervoor dat het recht alleen doorwerkt op onderliggende objecten van het type `user`, en niet op de OU zelf.

> [!VERIFIEER] Accounts die lid zijn van beschermde groepen (zoals `Domain Admins`, `Enterprise Admins` of `Account Operators`) vallen onder het `AdminSDHolder`-mechanisme (`adminCount=1`). Het `SDProp`-proces overschrijft elke 60 minuten hun ACL en schakelt overerving uit, waardoor helpdeskdelegatie bewust niet werkt op beheeraccounts.

## Voorbeeld

Controle-uitvoer van `dsacls` voor `OU=Medewerkers,DC=contoso,DC=local` op `DC-01.contoso.local`:

```text output
Access list:
Effective Permissions on this object are:
Allow CONTOSO\DL_OU-Medewerkers_PwdReset     SPECIAL ACCESS for Reset Password
                                             CONTROL ACCESS
                                             Inherited to user
Allow CONTOSO\DL_OU-Medewerkers_PwdReset     SPECIAL ACCESS for pwdLastSet
                                             WRITE PROPERTY
                                             READ PROPERTY
                                             Inherited to user
Allow CONTOSO\DL_OU-Medewerkers_PwdReset     SPECIAL ACCESS for lockoutTime
                                             WRITE PROPERTY
                                             READ PROPERTY
                                             Inherited to user

The command completed successfully
```

## Veelvoorkomende fouten

- Rechten delegeren aan losse gebruikersaccounts in plaats van aan een Domain Local-groep, waardoor bij personeelswisselingen de ACL's op meerdere OU's handmatig moeten worden aangepast.
- Alleen `Reset Password` toekennen en `pwdLastSet` of `lockoutTime` vergeten, waardoor de helpdesk het vinkje "User must change password at next logon" niet kan aanzetten of een gelockt account niet kan vrijgeven.
- De delegatie toepassen op de domeinroot (`DC=contoso,DC=local`) in plaats van op een specifieke gebruikers-OU, waardoor de helpdesk onbedoeld ook serviceaccounts of andere afdelingen kan beïnvloeden.
- De groep `Account Operators` gebruiken als snelle oplossing; deze ingebouwde groep heeft veel te brede rechten en mag onder andere ook gebruikers en groepen aanmaken en verwijderen.

## Controle achteraf

Verifieer de ACL op de OU met `dsacls` en test daadwerkelijk onder het helpdeskaccount (`h.devries`) of een wachtwoordreset op een testgebruiker in `OU=Medewerkers` slaagt en op een account buiten deze OU wordt geweigerd:

```powershell safe
dsacls "OU=Medewerkers,DC=contoso,DC=local" | Select-String -Pattern "DL_OU-Medewerkers_PwdReset" -Context 0,3
```
---
id: windows-server-dns-stub-zone-vs-secondary-zone
title: DNS Stub Zone versus Secondary Zone in Windows Server
category: windows-server
subcategory: DNS
description: Vergelijk DNS Stub Zones en Secondary Zones op werking, netwerkverkeer en redundantie, en configureer beide zonetypen met PowerShell.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [DNS, Windows Server, PowerShell, Active Directory]
tags: [dns, stub-zone, secondary-zone, zone-transfer, axfr, ixfr, naamresolutie, dns-server, ns-records, soa, conditional-forwarder, windows-server]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [dns-server-zones-records, ad-ds-forest-installeren, ad-replicatie-repadmin-dcdiag, windows-server-dhcp-ipv6-scope-stateful-stateless]
status: general
errorcodes: []
source: Microsoft Learn DNS Overview | https://learn.microsoft.com/en-us/windows-server/networking/dns/dns-top | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit naslagwerk wanneer je moet kiezen tussen een **Stub Zone** en een **Secondary Zone** op een Windows DNS-server, bijvoorbeeld bij het koppelen van twee Active Directory-forests, een overgenomen partnerdomein of een nevenvestiging met beperkte WAN-bandbreedte.

## Vergelijking Stub Zone vs. Secondary Zone

Beide zonetypen halen gegevens op bij een primaire (master) DNS-server, maar het doel en de hoeveelheid opgeslagen data verschillen sterk.

| Kenmerk | Stub Zone | Secondary Zone |
| --- | --- | --- |
| Opgeslagen records | Alleen `SOA`, `NS` en bijbehorende glue `A`/`AAAA`-records | Volledige alleen-lezen kopie van alle records in de zone |
| Autoritatieve antwoorden | Nee (verwijst door naar autoritatieve NS-servers) | Ja (beantwoordt queries rechtstreeks uit de lokale kopie) |
| Zone Transfer-verkeer | Zeer laag (alleen NS/SOA-wijzigingen) | Hoger (`AXFR` volledig of `IXFR` incrementeel) |
| Werking bij WAN-uitval | Geen naamresolutie als de master DNS-servers onbereikbaar zijn | Blijft lokale clients bedienen totdat de `Expire`-timer verloopt |
| AD-integratie mogelijk | Ja (kan in Active Directory worden opgeslagen) | Nee (altijd een tekstbestand in `C:\Windows\System32\dns`) |
| Typische toepassing | Dynamisch bijhouden van NS-servers van een ander domein/forest | Lokale redundantie en snelle naamresolutie op nevenvestiging |

## Stap 1: Zone Transfer toestaan op de primaire DNS-server

Voordat een andere DNS-server een Stub Zone of Secondary Zone kan ophalen, moet de primaire DNS-server (`SRV-MASTER` op `10.20.10.5`) Zone Transfers toestaan naar het IP-adres van de ontvangende DNS-server (`10.20.20.5`).

```powershell change admin
Set-DnsServerPrimaryZone -Name "partner.local" -SecureSecondaries TransferToSecureServers -SecondaryServers "10.20.20.5"
```

## Stap 2: Stub Zone of Secondary Zone aanmaken

Kies op de ontvangende DNS-server (`SRV-01`) het juiste zonetypemodulair via PowerShell. Een Stub Zone kan optioneel AD-geïntegreerd worden opgeslagen met `-ReplicationScope`; een Secondary Zone vereist altijd een lokaal `.dns`-bestand.

```powershell change admin
# Optie A: Stub Zone aanmaken (AD-geïntegreerd in het domein)
Add-DnsServerStubZone -Name "partner.local" -MasterServers "10.20.10.5" -ReplicationScope Domain

# Optie B: Secondary Zone aanmaken (lokaal zonebestand)
Add-DnsServerSecondaryZone -Name "branch.contoso.local" -MasterServers "10.20.10.5" -ZoneFile "branch.contoso.local.dns"
```

> [!VERIFIEER] Als je uitsluitend DNS-queries naar een vaste lijst doelservers wilt doorsturen zonder Zone Transfers (TCP 53) open te zetten, is een **Conditional Forwarder** vaak eenvoudiger dan een Stub Zone. Een Stub Zone biedt vooral voordeel wanneer de autoritatieve NS-servers in het doeldomein regelmatig veranderen.

## Voorbeeld

Overzicht van een Stub Zone (`partner.local`) en een Secondary Zone (`branch.contoso.local`) op `SRV-01.contoso.local` (`10.20.20.5`):

```text output
ZoneName             ZoneType  IsAutoCreated IsDsIntegrated IsReverseLookupZone
--------             --------  ------------- -------------- -------------------
branch.contoso.local Secondary False         False          False
contoso.local        Primary   False         True           False
partner.local        Stub      False         True           False

HostName RecordType RecordData
-------- ---------- ----------
@        SOA        [14][dc-01.partner.local.][hostmaster.partner.local.]
@        NS         dc-01.partner.local.
dc-01    A          10.20.10.5
```

In `partner.local` staan uitsluitend de `SOA`-, `NS`- en glue `A`-records, terwijl `branch.contoso.local` alle hostrecords lokaal bevat.

## Veelvoorkomende fouten

- Zone Transfers op de primaire DNS-server niet inschakelen (of instellen op "Any server" in plaats van specifieke IP-adressen, wat een veiligheidsrisico geeft).
- Vergeten dat Zone Transfers over `TCP 53` verlopen; wanneer een firewall alleen `UDP 53` doorlaat, mislukt de synchronisatie van zowel de Stub Zone als de Secondary Zone.
- Een Stub Zone inzetten met het idee om redundantie bij een WAN-storing te krijgen; een Stub Zone bevat geen hostrecords en kan zonder bereikbare autoritatieve server geen queries beantwoorden.
- Verouderde `NS`-records op de masterzone laten staan, waardoor de Stub Zone ongeldige verwijzingen blijft overnemen.

## Controle achteraf

Controleer de status van de zones, forceer zo nodig een verversing en test de naamresolutie met `Resolve-DnsName`:

```powershell safe
Get-DnsServerZone -Name "partner.local", "branch.contoso.local"
Get-DnsServerResourceRecord -ZoneName "partner.local"
Resolve-DnsName -Name "app01.partner.local" -Server "10.20.20.5"
```
---
id: windows-server-dhcp-ipv6-scope-stateful-stateless
title: DHCPv6-scope configureren voor Stateful en Stateless (SLAAC) IPv6
category: windows-server
subcategory: DHCP
description: Richt Windows Server DHCPv6 in voor Stateful adresuitgifte of Stateless optie-uitgifte naast SLAAC en stem dit af met Router Advertisements.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [DHCPv6, IPv6, SLAAC, Windows Server, PowerShell]
tags: [dhcpv6, ipv6, stateful, stateless, slaac, router-advertisement, m-flag, o-flag, dhcp-scope, dns-opties, prefix, windows-server]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [dhcp-scope-beheren, dns-server-zones-records, windows-server-dns-stub-zone-vs-secondary-zone, windows-server-gpo-wmi-filter-os-versie-bouwen]
status: practice
errorcodes: []
source: Microsoft Learn DHCP Server Management | https://learn.microsoft.com/en-us/windows-server/networking/technologies/dhcp/dhcp-top | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je in een IPv6-netwerk centraal IPv6-adressen (Stateful) of aanvullende netwerkopties zoals DNS-servers en het zoekdomein (Stateless) wilt uitdelen vanaf een Windows Server DHCP-server.

## Stateful DHCPv6 versus Stateless DHCPv6

Bij IPv6 bepaalt niet de DHCP-server, maar de **Router Advertisement (RA)** van de default gateway hoe clients hun configuratie ophalen via de **M-flag** (Managed) en **O-flag** (Other).

| Modus | Router RA-flags | Adresuitgifte | DNS en zoekdomein | Wanneer kiezen |
| --- | --- | --- | --- | --- |
| SLAAC (zonder DHCPv6) | `M=0`, `O=0` | Client via RA-prefix | Alleen via RDNSS/DNSSL in RA | Eenvoudige gastnetwerken of IoT |
| Stateless DHCPv6 | `M=0`, `O=1` | Client via SLAAC | Via DHCPv6-serveropties (`23`, `24`) | Wel centrale DNS-opties, geen lease-administratie |
| Stateful DHCPv6 | `M=1`, `O=0` of `1` | Via DHCPv6-scope (met leases) | Via DHCPv6-scopeopties (`23`, `24`) | Bedrijfsnetwerken met centrale IP-registratie en DDNS |

## Stap 1: Stateful DHCPv6-scope en opties aanmaken

Zorg eerst dat de Windows DHCP-server (`SRV-01`) zelf een statisch IPv6-adres heeft binnen het juiste `/64`-subnet (bijvoorbeeld `fd00:10:20:10::5/64`). Maak daarna de IPv6-scope, eventuele uitsluitingen en de DNS-opties aan.

```powershell change admin
# Stateful IPv6-scope aanmaken op een /64 ULA-prefix
Add-DhcpServerv6Scope -Prefix "fd00:10:20:10::" -Name "VLAN10-Werkstations-IPv6" -Description "Stateful DHCPv6 voor VLAN 10" -Preference 0

# Uitsluiting toevoegen voor servers en netwerkapparatuur
Add-DhcpServerv6ExclusionRange -Prefix "fd00:10:20:10::" -StartRange "fd00:10:20:10::1" -EndRange "fd00:10:20:10::ff"

# DNS-server (optie 23) en domeinzoeklijst (optie 24) instellen op scopeniveau
Set-DhcpServerv6OptionValue -Prefix "fd00:10:20:10::" -DnsServer "fd00:10:20:10::5" -DomainSearchList "contoso.local"
```

## Stap 2: Stateless DHCPv6 instellen (optioneel)

Wil je clients hun adres laten vormen via SLAAC (`M=0, O=1` op de router) en Windows Server alleen DNS-informatie laten uitdelen? Configureer dan alleen serveropties op IPv6-niveau zonder een actieve Stateful adresreeks uit te delen:

```powershell change admin
Set-DhcpServerv6OptionValue -DnsServer "fd00:10:20:10::5" -DomainSearchList "contoso.local"
```

> [!VERIFIEER] Een DHCPv6-server deelt nooit een default gateway uit; clients leren de default gateway altijd uit de Router Advertisement (RA) van de router. Controleer bovendien dat Android-apparaten standaard geen Stateful DHCPv6 ondersteunen en SLAAC vereisen in netwerken met mobiele toestellen.

## Voorbeeld

Uitvoer van de geconfigureerde IPv6-scope, opties en eerste lease op `SRV-01.contoso.local`:

```text output
Prefix           Name                    State  Preference PreferredLifetime ValidLifetime
------           ----                    -----  ---------- ----------------- -------------
fd00:10:20:10::  VLAN10-Werkstations-IPv6 Active 0          8.00:00:00        12.00:00:00

OptionId Name                     Type        Value
-------- ----                     ----        -----
23       DNS Recursive Name Server IPv6Address {fd00:10:20:10::5}
24       Domain Search List       String      {contoso.local}

IPAddress               ClientDuid                      HostName
---------               ----------                      --------
fd00:10:20:10::101      00-01-00-01-2d-9c-4a-10-00-15-5d WKS-01.contoso.local
```

## Veelvoorkomende fouten

- De `M`- en `O`-flags op de router of Layer-3 switch niet aanpassen, waardoor Windows-clients de nieuwe DHCPv6-server volledig negeren.
- De DHCPv6-server geen statisch IPv6-adres op de juiste netwerkinterface geven; de Windows DHCP-service bindt alleen op interfaces met een vast IPv6-adres.
- Verwachten dat DHCPv6 net als DHCPv4 een routeroptie (default gateway) meestuurt; zonder werkende Router Advertisements hebben clients geen standaardroute.
- Vergeten dat DHCPv6 gebruikmaakt van `UDP 546` (client) en `UDP 547` (server) en dat voor andere VLAN's een DHCPv6-relay op de router vereist is.

## Controle achteraf

Controleer op de server of de scope actief is en leases uitgeeft, en verifieer op een Windows-client met `ipconfig /all` of het IPv6-adres en de DNS-server kloppen:

```powershell safe
Get-DhcpServerv6Scope
Get-DhcpServerv6OptionValue -Prefix "fd00:10:20:10::"
Get-DhcpServerv6Lease -Prefix "fd00:10:20:10::"
```
---
id: windows-server-gpo-wmi-filter-os-versie-bouwen
title: GPO WMI-filters bouwen en testen op Windows OS-versie
category: windows-server
subcategory: Group Policy
description: Maak gerichte WMI-filters met WQL op Win32_OperatingSystem zodat een GPO alleen op specifieke Windows-werkstations of servers wordt toegepast.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Group Policy, WMI, WQL, PowerShell, Active Directory]
tags: [gpo, wmi-filter, wql, win32-operatingsystem, os-versie, producttype, group-policy, gpmc, windows-11, windows-server, powershell, troubleshooting]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [gpo-beheer-powershell, ad-gebruikers-groepen-powershell, wsus-installeren-configureren, windows-server-ad-ou-delegatie-wachtwoordreset-helpdesk]
status: practice
errorcodes: []
source: Microsoft Learn Group Policy Overview | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik een WMI-filter wanneer een Group Policy Object (GPO) aan een gedeelde OU is gekoppeld, maar alleen mag werken op een specifieke Windows-versie of serverrol, bijvoorbeeld uitsluitend op Windows 11-werkstations of uitsluitend op Windows Server member servers.

## Belangrijke eigenschappen van Win32_OperatingSystem

Alle OS-gerichte WMI-filters gebruiken de namespace `root\CIMv2` en de klasse `Win32_OperatingSystem`. Onderstaande eigenschappen zijn het betrouwbaarst voor filtering:

| Eigenschap | Voorbeeldwaarde | Betekenis |
| --- | --- | --- |
| `Version` | `10.0.%` | Hoofdversie van Windows 10, Windows 11 en Server 2016/2019/2022/2025 |
| `BuildNumber` | `22000`, `22631`, `26100` | Onderscheidt Windows 11 (`22000` en hoger) van Windows 10 (`19045`) |
| `ProductType` | `1`, `2`, `3` | `1` = Workstation, `2` = Domain Controller, `3` = Member Server |
| `OSArchitecture` | `64-bit` | Architectuur van het besturingssysteem |

## Stap 1: WQL-query opstellen

Gebruik korte, efficiënte WQL-query's in `root\CIMv2` zodat het evalueren tijdens het opstarten nauwelijks vertraging geeft.

```sql safe
-- Alleen Windows 11-werkstations (64-bit)
SELECT * FROM Win32_OperatingSystem
WHERE Version LIKE '10.0.%' AND BuildNumber >= '22000' AND ProductType = '1'

-- Alleen Windows Server 2022 en 2025 Member Servers (geen Domain Controllers)
SELECT * FROM Win32_OperatingSystem
WHERE Version LIKE '10.0.%' AND BuildNumber >= '20348' AND ProductType = '3'

-- Alleen Domain Controllers
SELECT * FROM Win32_OperatingSystem
WHERE ProductType = '2'
```

## Stap 2: Query vooraf testen met PowerShell

Test de WQL-query eerst op een representatief werkstation en op een server voordat je het filter in de Group Policy Management Console (GPMC) koppelt. Als het commando een object teruggeeft, evalueert het WMI-filter als **True** en wordt de GPO toegepast.

```powershell safe
$Query = "SELECT Caption, Version, BuildNumber, ProductType FROM Win32_OperatingSystem WHERE Version LIKE '10.0.%' AND BuildNumber >= '20348' AND ProductType = '3'"
Get-CimInstance -Namespace "root\CIMv2" -Query $Query | Format-Table -AutoSize
```

## Stap 3: WMI-filter aanmaken en koppelen in GPMC

1. Open **Group Policy Management** (`gpmc.msc`) en vouw het domein uit.
2. Klik met de rechtermuisknop op **WMI Filters** en kies **New**.
3. Geef een duidelijke naam op (bijvoorbeeld `OS - Windows Server 2022+ Member Servers`) en klik op **Add**.
4. Laat de namespace op `root\CIMv2`, plak de geteste WQL-query en klik op **OK** en **Save**.
5. Selecteer de doel-GPO en kies het nieuwe filter onderaan op het tabblad **Scope** bij **WMI Filtering**.

> [!VERIFIEER] In `Win32_OperatingSystem` is `BuildNumber` een stringveld en geen getal. Een vergelijking zoals `BuildNumber >= '22000'` werkt alfabetisch goed voor 5-cijferige builds (`19045`, `20348`, `22631`, `26100`), maar kan bij oudere 4-cijferige builds (`9600` van Server 2012 R2) onjuist als hoger worden gezien. Combineer `BuildNumber` daarom altijd met `Version LIKE '10.0.%'`.

## Voorbeeld

Testresultaat van de WQL-query op member server `SRV-01.contoso.local` en controle met `gpresult`:

```text output
Caption                                 Version    BuildNumber ProductType
-------                                 -------    ----------- -----------
Microsoft Windows Server 2022 Standard  10.0.20348 20348       3

Applied Group Policy Objects
----------------------------
    Default Domain Policy
    SRV-Baseline-Hardening

The following GPOs were not applied because they were filtered out
------------------------------------------------------------------
    WKS-Windows11-BitLocker
        Filtering:  Denied (WMI Filter)
```

## Veelvoorkomende fouten

- Filteren op `Version LIKE '11.%'` voor Windows 11; zowel Windows 10 als Windows 11 rapporteren intern `10.0`, dus je moet `BuildNumber` gebruiken om onderscheid te maken.
- `ProductType` weglaten, waardoor een GPO die bedoeld is voor werkstations per ongeluk ook op servers (of Domain Controllers) met dezelfde `10.0`-hoofdversie wordt toegepast.
- Langzame WMI-klassen zoals `Win32_Product` gebruiken in een WMI-filter, wat bij elke aanmelding of achtergrondverversing een herconfiguratie van MSI-pakketten en hoge CPU-belasting veroorzaakt.
- Meerdere WMI-filters proberen te koppelen aan één GPO; per GPO kan in Active Directory slechts één WMI-filter worden gekoppeld (plaats meerdere query's binnen datzelfde filter).

## Controle achteraf

Voer op een doelmachine een beleidsverversing uit en controleer in het RSoP-overzicht of de GPO is toegepast of door het WMI-filter is uitgesloten:

```powershell safe
gpupdate /force
gpresult /r /scope computer
```
