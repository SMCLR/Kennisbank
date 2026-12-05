---
id: windows-server-ad-recycle-bin-versus-system-state-keuze
title: AD Recycle Bin versus System State restore kiezen
category: windows-server
subcategory: Active Directory
description: Keuzehulp en werkwijze om het juiste herstelmechanisme te kiezen tussen de Active Directory Recycle Bin en een System State backup.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, AD Recycle Bin, Windows Server Backup, PowerShell]
tags: [active directory, ad recycle bin, prullenbak, system state, authoritative restore, non-authoritative restore, dsrm, tombstone, backup herstel, windows server, wbadmin, ntdsutil]
wp: [B1-K1-W2, P2-K1-W3, P2-K2-W2]
related: [windows-server-backup-wbadmin, ad-gebruikers-groepen-powershell, ad-replicatie-repadmin-dcdiag, ad-fsmo-rollen-netdom-ntdsutil]
status: practice
errorcodes: []
source: Microsoft Learn Active Directory Domain Services | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze keuzehulp wanneer een Active Directory-object, OU, GPO of volledige domeincontroller hersteld moet worden. De juiste keuze voorkomt onnodige herstarts in Directory Services Restore Mode (DSRM) en beperkt downtime tot minuten in plaats van uren.

## Vergelijking AD Recycle Bin en System State

| Criterium | AD Recycle Bin | System State restore |
| --- | --- | --- |
| Typisch scenario | Per ongeluk verwijderde gebruiker, groep, computer of OU | Corrupte AD-database (`ntds.dit`), verloren SYSVOL/GPO of mislukte massawijziging |
| Downtime DC | Geen, herstel gebeurt online | Wel, DC moet herstarten in DSRM |
| Behoud attributen en groepen | Volledig behouden binnen de Deleted Object Lifetime | Afhankelijk van back-upmoment; nieuwe wijzigingen gaan verloren |
| GPO en SYSVOL herstel | Alleen AD-container, niet de SYSVOL-bestanden | Volledig herstel van AD-database, SYSVOL en certificaatservices |
| Standaard bewaartermijn | 180 dagen (op nieuwe forests) | Afhankelijk van het retentiebeleid van de back-upsoftware |
| Voorwaarde vooraf | Eenmalig op forest-niveau ingeschakeld (onomkeerbaar) | Recente, valide System State-back-up binnen de Tombstone Lifetime |

> [!VERIFIEER] Controleer altijd of het forest-functionele niveau minimaal Windows Server 2008 R2 is en wat de ingestelde `msDS-deletedObjectLifetime` in jouw omgeving is, omdat deze per organisatie kan afwijken van 180 dagen.

## AD Recycle Bin controleren en gebruiken

Controleer eerst of de Recycle Bin actief is en zoek daarna het verwijderde object op.

```powershell safe
Get-ADOptionalFeature -Filter 'Name -like "Recycle Bin Feature"' |
    Select-Object Name, EnabledScopes

Get-ADObject -Filter 'isDeleted -eq $true -and Name -like "*Jansen*"' `
    -IncludeDeletedObjects |
    Select-Object Name, ObjectClass, LastKnownParent, ObjectGUID
```

Is de Recycle Bin nog niet ingeschakeld, activeer deze dan eenmalig als Enterprise Admin. Een verwijderd object zet je vervolgens online terug met `Restore-ADObject`.

```powershell change admin
# Eenmalig inschakelen op forest-niveau (kan niet ongedaan worden gemaakt)
Enable-ADOptionalFeature 'Recycle Bin Feature' `
    -Scope ForestOrConfigurationSet `
    -Target 'contoso.local'

# Verwijderd object herstellen op basis van ObjectGUID
Restore-ADObject -Identity '3f91a2c4-8b10-4c55-9e21-7a6d4b8c1201'
```

## Wanneer een System State restore nodig is

Kies voor een System State restore met Windows Server Backup (`wbadmin`) en eventueel `ntdsutil` wanneer objecten zijn gewijzigd maar niet verwijderd, wanneer de AD-database corrupt is of wanneer de Recycle Bin niet aanstond. Voor het terugdraaien van foutieve wijzigingen op een nog bestaand object is na de non-authoritative restore in DSRM een authoritative markering nodig.

```powershell safe
wbadmin get versions
```

## Voorbeeld

Op `DC-01.contoso.local` (`10.20.10.5`) is account `p.jansen` per ongeluk verwijderd. Met AD Recycle Bin is herstel zonder herstart direct uitgevoerd.

```text output
PS C:\> Get-ADObject -Filter 'Name -like "*p.jansen*"' -IncludeDeletedObjects | Select-Object Name, LastKnownParent, ObjectGUID

Name                                               LastKnownParent                        ObjectGUID
----                                               ---------------                        ----------
p.jansen\0ADEL:3f91a2c4-8b10-4c55-9e21-7a6d4b8c... OU=Verkoop,DC=contoso,DC=local         3f91a2c4-8b10-4c55-9e21-7a6d4b8c1201

PS C:\> Restore-ADObject -Identity '3f91a2c4-8b10-4c55-9e21-7a6d4b8c1201'
PS C:\> Get-ADUser -Identity 'p.jansen' | Select-Object SamAccountName, Enabled, DistinguishedName

SamAccountName Enabled DistinguishedName
-------------- ------- -----------------
p.jansen          True CN=p.jansen,OU=Verkoop,DC=contoso,DC=local
```

## Veelvoorkomende fouten

- **Recycle Bin pas inschakelen na het incident**: objecten die voor het inschakelen zijn verwijderd missen hun gekoppelde attributen en groepslidmaatschappen.
- **Kind-object herstellen voor de verwijderde OU**: als de bovenliggende OU ook is verwijderd, moet je eerst de OU herstellen en pas daarna de onderliggende gebruikers of computers.
- **System State terugzetten zonder authoritative stap**: na een normale restore overschrijft AD-replicatie de teruggezette gegevens weer met de nieuwere status van andere DC's.
- **Terugzetten van een te oude back-up**: een System State-back-up ouder dan de Tombstone Lifetime veroorzaakt lingering objects en replicatiefouten.

## Controle achteraf

Verifieer dat het herstelde object weer actief is, dat groepslidmaatschappen kloppen en dat replicatie tussen alle domeincontrollers foutloos verloopt.

```powershell safe
Get-ADUser -Identity 'p.jansen' -Properties MemberOf, Enabled |
    Select-Object SamAccountName, Enabled, MemberOf
repadmin /replsummary
```
---
id: windows-server-ad-group-scope-domain-local-global-universal
title: AD-groepsbereiken Domain Local, Global en Universal kiezen
category: windows-server
subcategory: Active Directory
description: Overzicht van Active Directory-groepsbereiken (Domain Local, Global en Universal) en de juiste toepassing binnen het AGDLP- en AGUDLP-model.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, AGDLP, PowerShell, NTFS]
tags: [active directory, group scope, groepsbereik, domain local, global group, universal group, agdlp, agudlp, global catalog, nesting, machtigingen, rbac]
wp: [B1-K1-W2, B1-K1-W3, P2-K1-W2]
related: [ad-gebruikers-groepen-powershell, fileserver-agdlp-smbshare, ad-ds-forest-installeren, ad-replicatie-repadmin-dcdiag]
status: general
errorcodes: []
source: Microsoft Learn Active Directory Security Groups | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/understand-security-groups | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze uitleg bij het ontwerpen en beheren van beveiligingsgroepen in Active Directory. Door elk groepsbereik volgens het AGDLP- of AGUDLP-model in te zetten blijven bestands- en applicatierechten overzichtelijk, schaalbaar en veilig.

## Overzicht van groepsbereiken

| Eigenschap | Global (GG) | Domain Local (DL) | Universal (UG) |
| --- | --- | --- | --- |
| Doel in AGDLP/AGUDLP | Gebruikers en computers per rol of afdeling bundelen | Machtigingen toekennen op een specifieke bron (share, printer) | Global-groepen uit meerdere domeinen samenvoegen |
| Mogelijke leden | Accounts en Global-groepen uit hetzelfde domein | Accounts, Global- en Universal-groepen uit het hele forest, en eigen Domain Local-groepen | Accounts, Global- en Universal-groepen uit elk domein in het forest |
| Kan lid zijn van | Global-groepen (eigen domein), Universal- en Domain Local-groepen (hele forest) | Alleen andere Domain Local-groepen in hetzelfde domein | Universal-groepen en Domain Local-groepen in het hele forest |
| Rechten toekennen op | Alle domeinen in het forest (niet aanbevolen direct) | Bronnen binnen hetzelfde domein (best practice) | Alle domeinen in het forest |
| Global Catalog-replicatie | Alleen groepsobject, niet de leden | Niet gerepliceerd naar Global Catalog | Groepsobject en volledige ledenlijst worden gerepliceerd |

> [!VERIFIEER] Controleer het domeinfunctionele niveau van de omgeving; in oudere gemengde domeinen golden extra beperkingen voor nesting en scope-conversie, al ondersteunen Windows Server 2016/2022/2025 standaard native-gedrag.

## Praktische inrichting met AGDLP en AGUDLP

In een enkel domein volstaat **AGDLP** (Accounts in Global-groep, Global-groep in Domain Local-groep, Permissions op de Domain Local-groep). In een forest met meerdere domeinen plaats je een **Universal-groep** tussen Global en Domain Local (**AGUDLP**), zodat rechten over domeingrenzen heen beheersbaar blijven.

```powershell change admin
# 1. Rolgroep maken (Global)
New-ADGroup -Name 'GG-Financien' -GroupScope Global -GroupCategory Security `
    -Path 'OU=Groepen,DC=contoso,DC=local'

# 2. Bronmachtiging-groep maken (Domain Local)
New-ADGroup -Name 'DL-SRV01-Financien-RW' -GroupScope DomainLocal -GroupCategory Security `
    -Path 'OU=Groepen,DC=contoso,DC=local'

# 3. Gebruiker in Global-groep en Global-groep in Domain Local-groep plaatsen
Add-ADGroupMember -Identity 'GG-Financien' -Members 'p.jansen'
Add-ADGroupMember -Identity 'DL-SRV01-Financien-RW' -Members 'GG-Financien'
```

Moet je een bestaande groep omzetten, dan kun je een Global-groep niet rechtstreeks naar Domain Local wijzigen. Zet de groep eerst om naar Universal en daarna pas naar Domain Local (mits de huidige lidmaatschappen dat toelaten).

## Voorbeeld

Op `DC-01.contoso.local` controleren we de opbouw van de groepen voor de map Financien op `SRV-01`.

```text output
PS C:\> Get-ADGroup -Filter 'Name -like "*Financien*"' | Select-Object Name, GroupScope, GroupCategory

Name                  GroupScope  GroupCategory
----                  ----------  -------------
GG-Financien          Global      Security
DL-SRV01-Financien-RW DomainLocal Security

PS C:\> Get-ADGroupMember -Identity 'DL-SRV01-Financien-RW' | Select-Object Name, ObjectClass

Name         ObjectClass
----         -----------
GG-Financien group

PS C:\> Get-ADGroupMember -Identity 'DL-SRV01-Financien-RW' -Recursive | Select-Object SamAccountName

SamAccountName
--------------
p.jansen
```

## Veelvoorkomende fouten

- **Rechten direct aan gebruikers of Global-groepen toekennen**: bij functiewisselingen of servermigraties ontstaat snel onoverzichtelijke ACL-vervuiling.
- **Individuele gebruikers direct in Universal-groepen zetten**: elke mutatie triggert Global Catalog-replicatie door het hele forest; nest daarom Global-groepen in een Universal-groep.
- **Distribution-groep kiezen in plaats van Security-groep**: distributiegroepen hebben geen SID voor toegangscontrole en kunnen niet in NTFS- of share-ACL's worden gebruikt.
- **Verkeerde nesting-richting proberen**: een Domain Local-groep kan niet worden toegevoegd als lid van een Global- of Universal-groep.

## Controle achteraf

Controleer de groepsbereiken, de geneste structuur en het resulterende effectieve lidmaatschap op de domeincontroller.

```powershell safe
Get-ADGroup -Identity 'DL-SRV01-Financien-RW' |
    Select-Object Name, GroupScope, GroupCategory
Get-ADGroupMember -Identity 'DL-SRV01-Financien-RW' -Recursive |
    Select-Object Name, SamAccountName, ObjectClass
```
---
id: windows-server-dns-root-hints-versus-forwarders-prestatie
title: DNS Root Hints versus Forwarders voor naamresolutie en prestaties
category: windows-server
subcategory: DNS
description: Vergelijking tussen DNS Root Hints en Forwarders op Windows Server, inclusief impact op latentie, caching en betrouwbaarheid.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows DNS Server, PowerShell, DNS, TCP/UDP 53]
tags: [dns, root hints, forwarders, conditional forwarders, naamresolutie, recursie, caching, latentie, windows server, dnsserver, prestaties, udp 53]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W1]
related: [dns-server-zones-records, ad-replicatie-repadmin-dcdiag, windows-server-dhcp-conflict-detection-delay-instellen, ad-ds-forest-installeren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server DNS | https://learn.microsoft.com/en-us/windows-server/networking/dns/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit overzicht om op Windows DNS-servers de optimale strategie voor externe naamresolutie te kiezen. Een goede balans tussen Forwarders en Root Hints verlaagt de gemiddelde responstijd en voorkomt dat internetresolutie uitvalt bij storingen bij een externe DNS-provider.

## Verschil tussen Forwarders en Root Hints

| Eigenschap | Forwarders | Root Hints |
| --- | --- | --- |
| Werking bij cache-miss | Stuurt de volledige recursieve vraag door naar een upstream DNS-server (zoals ISP, firewall of 1.1.1.1/9.9.9.9) | Voert zelf iteratieve queries uit vanaf de root-servers (`.`), via TLD (`.nl`) naar de autoritatieve DNS-server |
| Aantal externe queries | Meestal 1 query voor het antwoord | Meerdere opeenvolgende queries (3 tot 5+ hops) |
| Prestaties en cache | Sneller bij eerste opvraging dankzij de grote gedeelde cache van de upstream resolver | Langzamer bij koude cache; daarna vergelijkbaar zodra het resultaat lokaal gecachet is |
| Firewall-eisen | Alleen uitgaand UDP/TCP 53 (of DoH/DoT via proxy) naar specifieke forwarder-IP's | Uitgaand UDP/TCP 53 naar alle willekeurige DNS-servers op internet |
| Afhankelijkheid | Afhankelijk van beschikbaarheid en filtering van de gekozen forwarder | Geen enkele commerciële tussenpartij; rechtstreeks via de 13 root-clusters |
| Beste praktijk | Primair inzetten met minimaal 2 redundante forwarders | Aan laten staan als automatische fallback (`UseRootHint $true`) als firewall dit toestaat |

> [!VERIFIEER] Controleer het beveiligingsbeleid van de organisatie: in streng gesegmenteerde netwerken blokkeert de perimeterfirewall vaak directe DNS-queries naar internet, waardoor alleen interne of goedgekeurde forwarders werken en fallback op Root Hints niet bereikbaar is.

## Forwarders en Root Hints bekijken en instellen

Inspecteer eerst de huidige forwarders, timeouts en root hints op de DNS-server.

```powershell safe
Get-DnsServerForwarder
Get-DnsServerRecursion
(Get-DnsServerRootHint).Count
```

Configureer vervolgens twee betrouwbare forwarders met een korte timeout (standaard 3 seconden) en behoud Root Hints als terugvaloptie wanneer direct uitgaand DNS-verkeer is toegestaan.

```powershell change admin
Set-DnsServerForwarder -IPAddress '1.1.1.1', '9.9.9.9' `
    -Timeout 3 `
    -UseRootHint $true `
    -PassThru
```

Voor partnerdomeinen of interne subzones op een andere DNS-server gebruik je geen algemene forwarder, maar een **Conditional Forwarder** via `Add-DnsServerConditionalForwarderZone`.

## Voorbeeld

Op `DC-01.contoso.local` (`10.20.10.5`) controleren we de ingestelde forwarders en testen we een externe naamresolutie inclusief responstijd.

```text output
PS C:\> Get-DnsServerForwarder

UseRootHint        : True
Timeout(s)         : 3
EnableReordering   : True
IPAddress          : {1.1.1.1, 9.9.9.9}
ReorderedIPAddress : {1.1.1.1, 9.9.9.9}

PS C:\> (Measure-Command { Resolve-DnsName -Name 'www.microsoft.com' -Server '10.20.10.5' }).TotalMilliseconds
18.42
```

## Veelvoorkomende fouten

- **Forwarding-lus aanmaken**: DC-01 laten forwarden naar DC-02 en DC-02 terug naar DC-01 veroorzaakt hoge CPU-belasting en DNS-timeouts.
- **Slechts een forwarder zonder Root Hints**: als die ene upstream server uitvalt, werkt geen enkele externe naamresolutie meer.
- **Root Hints gebruiken achter een blokkerende firewall**: als alleen de forwarder-IP's op poort 53 zijn toegestaan, levert terugvallen op Root Hints alsnog timeouts op.
- **Prestaties meten zonder lege cache**: herhaalde metingen komen uit de lokale DNS-cache en tonen daardoor het verschil tussen forwarder en root hints niet realistisch.

## Controle achteraf

Test zowel interne als externe naamresolutie tegen de DNS-server en verifieer dat `EnableReordering` en `Timeout` naar wens zijn ingesteld.

```powershell safe
Get-DnsServerForwarder | Select-Object IPAddress, Timeout, UseRootHint, EnableReordering
Resolve-DnsName -Name 'dc-01.contoso.local' -Server '10.20.10.5'
Resolve-DnsName -Name 'www.iana.org' -Server '10.20.10.5' -DnsOnly
```
---
id: windows-server-dhcp-conflict-detection-delay-instellen
title: DHCP Conflict Detection instellen en vertraging beperken
category: windows-server
subcategory: DHCP
description: Configuratie van DHCP Conflict Detection Attempts op Windows Server om dubbele IP-adressen te voorkomen zonder onnodige leasevertraging.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows DHCP Server, PowerShell, ICMP, IPv4]
tags: [dhcp, conflict detection, ip-conflict, bad_address, icmp, ping, lease, vertraging, windows server, dhcpserver, ipv4, failover]
wp: [B1-K1-W2, P2-K1-W2, P2-K2-W2]
related: [dhcp-scope-beheren, dns-server-zones-records, windows-server-dns-root-hints-versus-forwarders-prestatie, ad-ds-forest-installeren]
status: practice
errorcodes: []
source: Microsoft Learn DhcpServer PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je dubbele IP-adressen in een subnet wilt voorkomen, bijvoorbeeld na een migratie, bij ongedocumenteerde statische IP's of na herstel van een DHCP-database. Tegelijk zorg je ervoor dat clients geen onnodige wachttijd of timeouts krijgen tijdens het opvragen van een IP-adres.

## Werking en invloed op leasevertraging

Voordat Windows DHCP Server een `DHCPOFFER` verstuurt, stuurt de server bij ingeschakelde Conflict Detection een ICMP Echo Request (ping) naar het kandidaat-IP-adres. Krijgt de server antwoord, dan markeert hij het adres als `BAD_ADDRESS` en probeert hij het volgende vrije IP.

| Waarde `ConflictDetectionAttempts` | Aantal ICMP-pings | Extra vertraging per nieuw IP-aanbod | Advies |
| --- | --- | --- | --- |
| `0` (standaard) | 0 | Geen vertraging | Standaard in goed gedocumenteerde netwerken zonder conflicten |
| `1` | 1 | Circa 1 seconde | Beste keuze bij vermoeden van conflicten of na DHCP-herstel |
| `2` | 2 | Circa 2 seconden | Alleen tijdelijk bij instabiele netwerken met pakketverlies |
| `3` tot `5` | 3 tot 5 | 3 tot 5+ seconden | Afgeraden; veroorzaakt vertraging en timeouts bij PXE, VoIP en Wi-Fi |

> [!VERIFIEER] De instelling `ConflictDetectionAttempts` geldt op serverniveau voor alle IPv4-scopes op die DHCP-server en wordt niet automatisch gesynchroniseerd tussen DHCP Failover-partners; stel de waarde daarom handmatig op beide nodes in.

## Conflict Detection controleren en instellen

Controleer eerst de huidige instelling en kijk of er al `BAD_ADDRESS`-vermeldingen in de scopes aanwezig zijn.

```powershell safe
Get-DhcpServerSetting | Select-Object ConflictDetectionAttempts, IsAuthorized
Get-DhcpServerv4Scope | ForEach-Object {
    Get-DhcpServerv4Lease -ScopeId $_.ScopeId |
        Where-Object { $_.AddressState -like '*Bad*' -or $_.HostName -eq 'BAD_ADDRESS' }
}
```

Stel vervolgens `ConflictDetectionAttempts` in op `1` (of `2` bij een acute migratie) en verlaag deze weer naar `0` of `1` zodra de oorzaken van statische IP-conflicten zijn opgelost.

```powershell change admin
Set-DhcpServerSetting -ConflictDetectionAttempts 1
```

## Voorbeeld

Op DHCP-server `SRV-01.contoso.local` (`10.20.10.5`) is Conflict Detection op `1` gezet nadat een printer met een handmatig IP binnen scope `10.20.20.0` een conflict veroorzaakte.

```text output
PS C:\> Get-DhcpServerSetting | Select-Object ConflictDetectionAttempts, IsAuthorized

ConflictDetectionAttempts IsAuthorized
------------------------- ------------
                        1         True

PS C:\> Get-DhcpServerv4Lease -ScopeId '10.20.20.0' | Where-Object { $_.HostName -eq 'BAD_ADDRESS' } | Select-Object IPAddress, ScopeId, HostName, AddressState

IPAddress   ScopeId    HostName    AddressState
---------   -------    --------    ------------
10.20.20.45 10.20.20.0 BAD_ADDRESS Active
```

## Veelvoorkomende fouten

- **Waarde te hoog instellen (3 of hoger)**: bij drukke netwerken of PXE-boot wachten clients te lang op een `DHCPOFFER`, waardoor opstarten of Wi-Fi-roaming mislukt.
- **Denken dat ping elk apparaat detecteert**: hosts waarop Windows Firewall of een apparaatbeleid ICMP Echo blokkeert reageren niet op de ping, waardoor alsnog een IP-conflict kan optreden.
- **Alleen een server van een DHCP Failover-paar aanpassen**: clients die via de partner-node een lease krijgen hebben dan geen conflictcontrole.
- **`BAD_ADDRESS` verwijderen zonder oorzaak op te lossen**: het foutieve apparaat blijft actief op het IP-adres en veroorzaakt direct een nieuw conflict; leg statische apparaten vast met een exclusion of DHCP-reservering.

## Controle achteraf

Controleer op elke DHCP-server de actieve waarde en onderzoek eventuele nieuwe `BAD_ADDRESS`-leases om de onderliggende apparaten te achterhalen.

```powershell safe
Get-DhcpServerSetting | Select-Object ConflictDetectionAttempts, ActivatePolicies
Get-DhcpServerv4ScopeStatistics -ScopeId '10.20.20.0' |
    Select-Object ScopeId, AddressesInUse, AddressesFree, PercentageInUse
```
---
id: windows-server-gpo-enforced-versus-block-inheritance
title: GPO Enforced versus Block Inheritance en verwerkingsvolgorde
category: windows-server
subcategory: Group Policy
description: Uitleg en beheer van GPO Enforced en Block Inheritance binnen de LSDOU-verwerkingsvolgorde in Active Directory.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Group Policy, Active Directory, PowerShell, GPMC]
tags: [gpo, group policy, enforced, block inheritance, lsdou, ou, voorrang, precedence, gpresult, rsop, active directory, windows server]
wp: [B1-K1-W2, B1-K1-W3, P2-K2-W2]
related: [gpo-beheer-powershell, ad-gebruikers-groepen-powershell, windows-server-ad-group-scope-domain-local-global-universal, ad-replicatie-repadmin-dcdiag]
status: general
errorcodes: []
source: Microsoft Learn Group Policy Overview | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie om de exacte voorrang van Group Policy Objects (GPO's) te bepalen wanneer uitzonderingen op OU-niveau nodig zijn. Zo voorkom je dat beveiligingsbeleid onbedoeld wordt geblokkeerd of dat beheerders vastlopen in tegenstrijdige instellingen.

## Verwerkingsvolgorde LSDOU en uitzonderingen

Windows verwerkt GPO's standaard in de volgorde **L**ocal, **S**ite, **D**omain en daarna **O**rganizational **U**nit (van bovenliggende OU naar sub-OU). Bij conflicterende instellingen wint normaal gesproken de GPO die als laatste wordt toegepast.

| Instelling | Waar ingesteld | Effect op verwerking | Wie wint bij conflict |
| --- | --- | --- | --- |
| Standaard LSDOU | Automatisch | Local -> Site -> Domain -> Parent OU -> Child OU | Meest specifieke (laagste) OU wint |
| Link Order (1, 2, 3) | Op dezelfde container (bijv. een OU) | Verwerkt van hoogste getal naar `1` | Link Order `1` heeft de hoogste prioriteit |
| Block Inheritance | Op een OU | Blokkeert niet-afgedwongen GPO's van hogere containers (Site, Domain, Parent OU) | Alleen GPO's direct op de OU (plus hogere Enforced-GPO's) |
| Enforced (voorheen No Override) | Op een GPO-koppeling (Link) | Dwingt instellingen af voor alle onderliggende OU's | De Enforced-GPO wint van lagere niet-Enforced GPO's |
| Enforced + Block Inheritance samen | Link op hoog niveau + blokkade op lagere OU | **Enforced wint altijd van Block Inheritance** | Hoogst gelegen Enforced-GPO met hoogste voorrang wint |

> [!VERIFIEER] Houd er rekening mee dat een `Enforced` GPO alsnog wordt overgeslagen als de gebruiker of computer geen `Apply Group Policy`-recht heeft via Security Filtering of niet voldoet aan een gekoppeld WMI-filter.

## Beheren met PowerShell

Bekijk eerst de effectieve overerving en koppelingen op een specifieke OU met `Get-GPInheritance`.

```powershell safe
Get-GPInheritance -Target 'OU=Kiosk,OU=Werkstations,DC=contoso,DC=local'
```

Stel `Block Inheritance` in op een uitzonderings-OU of markeer een kritieke beveiligings-GPO (zoals wachtwoord- of firewallbeleid) als `Enforced` op domeinniveau.

```powershell change admin
# Overerving blokkeren op een specifieke OU
Set-GPInheritance -Target 'OU=Kiosk,OU=Werkstations,DC=contoso,DC=local' -IsBlocked Yes

# Beveiligings-GPO afdwingen op domeinniveau (gaat voor Block Inheritance)
Set-GPLink -Name 'GPO-Basis-Beveiliging' `
    -Target 'DC=contoso,DC=local' `
    -Enforced Yes `
    -Order 1
```

## Voorbeeld

Op `DC-01.contoso.local` controleren we welke GPO's actief zijn op `OU=Kiosk,OU=Werkstations,DC=contoso,DC=local` nadat Block Inheritance is ingeschakeld en `GPO-Basis-Beveiliging` op domeinniveau als Enforced staat ingesteld.

```text output
PS C:\> Get-GPInheritance -Target 'OU=Kiosk,OU=Werkstations,DC=contoso,DC=local'

Name                  : Kiosk
ContainerType         : OU
Path                  : ou=kiosk,ou=werkstations,dc=contoso,dc=local
GpoInheritanceBlocked : Yes
GpoLinks              : {GPO-Kiosk-Vergrendeling}
InheritedGpoLinks     : {GPO-Basis-Beveiliging}
```

Ondanks `GpoInheritanceBlocked : Yes` verschijnt `GPO-Basis-Beveiliging` toch bij `InheritedGpoLinks`, omdat de koppeling op `DC=contoso,DC=local` de vlag `Enforced` heeft.

## Veelvoorkomende fouten

- **Verwachten dat Block Inheritance ook Enforced-GPO's tegenhoudt**: een Enforced-koppeling omzeilt Block Inheritance altijd, wat bedoeld is om verplicht beveiligingsbeleid te beschermen.
- **Overmatig gebruik van Enforced en Block Inheritance**: veel uitzonderingen maken probleemoplossing onoverzichtelijk; bouw liever een schone OU-structuur per apparaattype.
- **Link Order verkeerd om lezen**: Link Order `1` wordt als laatste toegepast en heeft dus de hoogste prioriteit binnen die container, niet de laagste.
- **Vergeten dat Enforced per link geldt**: als dezelfde GPO aan twee OU's gekoppeld is, geldt `Enforced` alleen op de specifieke link waar je dit instelt.

## Controle achteraf

Controleer op een doelwerkstation (zoals `WS-01`) welke GPO's daadwerkelijk zijn toegepast en welke zijn gefilterd of overgeslagen.

```powershell safe
Get-GPInheritance -Target 'OU=Kiosk,OU=Werkstations,DC=contoso,DC=local' |
    Select-Object Path, GpoInheritanceBlocked, GpoLinks, InheritedGpoLinks
gpresult /r /scope computer
```
