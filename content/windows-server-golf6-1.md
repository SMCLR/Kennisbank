---
id: windows-server-ad-protected-users-kerberos-effect
title: Protected Users-groep en het effect op Kerberos-authenticatie
category: windows-server
subcategory: Active Directory
description: Legt uit hoe de Active Directory-groep Protected Users Kerberos-authenticatie verscherpt en NTLM, zwakke versleuteling en credential caching blokkeert.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Active Directory, Kerberos, PowerShell]
tags: [Protected Users, Kerberos, NTLM, TGT, AES, credential caching, Active Directory, beveiligingsgroep, RC4, delegatie, authenticatie, privileged accounts]
wp: [B1-K2-W1, P2-K2-W1]
related: [kerberos-ntlm-authenticatie-klist, ad-gebruikers-groepen-powershell, windows-server-ad-kerberos-armoring-fast-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerdersaccounts met hoge rechten zijn een primair doelwit voor aanvallen zoals Pass-the-Hash en Pass-the-Ticket. Door beheeraccounts toe te voegen aan de ingebouwde Active Directory-beveiligingsgroep `Protected Users` dwing je strengere authenticatieregels af op zowel Windows-clients als Domain Controllers.

## Werking op client- en domeincontrollerniveau

Lidmaatschap van `Protected Users` werkt op twee lagen. Zodra een lid inlogt op een Windows-client, schakelt het besturingssysteem zwakke authenticatie- en cachingmechanismen uit. Daarnaast dwingt de Domain Controller strengere Kerberos-beperkingen af zodra het domein op het juiste functieniveau draait.

| Eigenschap | Standaard AD-gebruiker | Lid van Protected Users |
| --- | --- | --- |
| NTLM-authenticatie | Toegestaan | Geblokkeerd op client en DC |
| CredSSP en Digest | Mogelijk via beleid | Geblokkeerd op client |
| Kerberos-versleuteling | RC4 en AES mogelijk | Alleen AES (geen DES of RC4) |
| TGT-geldigheidsduur | Standaard 10 uur | Maximaal 4 uur |
| TGT-vernieuwing | Tot 7 dagen vernieuwbaar | Geen vernieuwing na afloop |
| Kerberos-delegatie | Mogelijk indien geconfigureerd | Unconstrained en constrained geblokkeerd |
| Offline credential caching | Standaard actief | Uitgeschakeld (geen cached logon) |

> [!VERIFIEER]
> De afdwinging aan de kant van de Domain Controller vereist minimaal Domain Functional Level (DFL) Windows Server 2012 R2. Op Windows Server 2022 en 2025 is dit standaard beschikbaar, maar controleer in gemengde of gemigreerde omgevingen altijd het actuele DFL en eventuele RC4-afhankelijkheden van oudere applicaties.

## Beheren met PowerShell

Controleer eerst het domeinfunctieniveau en de huidige leden van `Protected Users` voordat je accounts toevoegt.

```powershell safe
Get-ADDomain | Select-Object DNSRoot, DomainMode
Get-ADGroupMember -Identity "Protected Users" | Select-Object Name, SamAccountName, ObjectClass
```

Voeg uitsluitend persoonlijke beheeraccounts (zoals Tier-0 of Domain Admin-accounts) toe en nooit machine- of serviceaccounts.

```powershell change admin
Add-ADGroupMember -Identity "Protected Users" -Members "adm-jansen"
```

Moet een account met spoed uit de groep worden gehaald omdat een kritieke beheertool terugvalt op NTLM, verwijder het account dan bewust en herstel de ticketcache na opnieuw aanmelden.

```powershell danger admin
Remove-ADGroupMember -Identity "Protected Users" -Members "adm-jansen" -Confirm:$true
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01` binnen `contoso.local` toont het domeinfunctieniveau, het lidmaatschap en een actief Kerberos TGT met AES256 zonder vernieuwingsvlag.

```text output
PS C:\> Get-ADDomain | Select-Object DNSRoot, DomainMode
DNSRoot       DomainMode
-------       ----------
contoso.local Windows2016Domain

PS C:\> Get-ADGroupMember -Identity "Protected Users" | Select-Object Name, SamAccountName
Name       SamAccountName
----       --------------
Adm Jansen adm-jansen

PS C:\> klist tgt
Cached TGT:
ServiceName        : krbtgt/CONTOSO.LOCAL
TargetName         : krbtgt/CONTOSO.LOCAL
FullServiceName    : adm-jansen
DomainName         : CONTOSO.LOCAL
TicketFlags        : 0x40a10000 -> forwardable renewable_ok pre_authent name_canonicalize
StartTime          : 12/6/2026 09:00:12 (local)
EndTime            : 12/6/2026 13:00:12 (local)
RenewUntil         : 12/6/2026 13:00:12 (local)
Session Key Type   : AES-256-CTS-HMAC-SHA1-96
```

## Veelvoorkomende fouten

- **Inloggen op IP-adres via RDP of SMB**: Kerberos werkt op basis van SPN en FQDN (`SRV-DC01.contoso.local`). Een verbinding naar een IP-adres valt terug op NTLM en mislukt voor leden van `Protected Users`.
- **Serviceaccounts of gMSA toevoegen**: Accounts voor services, geplande taken of het `krbtgt`-account horen nooit in `Protected Users`, omdat applicaties die op NTLM of delegatie steunen direct uitvallen.
- **Offline laptopgebruik**: Omdat Windows geen cached credentials opslaat voor leden, kan de gebruiker niet inloggen zonder bereikbare Domain Controller.
- **Oud domeinfunctieniveau**: Bij een DFL lager dan Windows Server 2012 R2 werken alleen de clientbeperkingen en dwingt de DC de 4-uurs TGT-limiet niet af.

## Controle achteraf

Verifieer na het opnieuw aanmelden van het beheeraccount dat het ticket een geldigheid van 4 uur heeft, AES gebruikt en dat er geen onverwachte aanmeldfouten optreden in de beveiligingslogboeken.

```powershell safe
Get-ADGroupMember -Identity "Protected Users" | Format-Table Name, SamAccountName
klist tgt
Get-WinEvent -LogName "Microsoft-Windows-Authentication/ProtectedUserFailures-DomainController" -MaxEvents 10 -ErrorAction SilentlyContinue
```

---
id: windows-server-ad-kerberos-armoring-fast-concept
title: Kerberos Armoring (FAST) in Active Directory begrijpen en configureren
category: windows-server
subcategory: Active Directory
description: Verklaart hoe Kerberos Armoring (RFC 6113 FAST) Kerberos-aanvragen beschermt tegen offline wachtwoordaanvallen en hoe je dit via Group Policy inschakelt.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Active Directory, Kerberos, Group Policy, PowerShell]
tags: [Kerberos Armoring, FAST, RFC 6113, KDC, AS-REQ, pre-authentication, GPO, Active Directory, Claims, Compound Authentication, AS-REP Roasting, beveiliging]
wp: [B1-K2-W1, P2-K2-W1]
related: [kerberos-ntlm-authenticatie-klist, windows-server-ad-protected-users-kerberos-effect, ad-gebruikers-groepen-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard Kerberos-pre-authenticatie versleutelt een tijdstempel met een sleutel die is afgeleid van het gebruikerswachtwoord. Als een aanvaller dat netwerkverkeer onderschept, kan het wachtwoord offline worden gekraakt. Met Kerberos Armoring — officieel Flexible Authentication Secure Tunneling (FAST, RFC 6113) — verpak je Kerberos-berichten in een beveiligde tunnel tussen de computer en de Domain Controller.

## Hoe Kerberos Armoring (FAST) werkt

Bij FAST gebruikt het Windows-werkstation eerst het eigen computeraccount-TGT (de armor key) om een versleutelde buitenlaag op te zetten naar het Key Distribution Center (KDC). De echte `AS-REQ` en `AS-REP` van de gebruiker, plus eventuele foutmeldingen, reizen binnen die tunnel. Daardoor zijn offline brute-force-aanvallen op pre-authenticatie en downgrade-aanvallen op Kerberos-foutberichten niet meer mogelijk. Daarnaast is FAST de technische basis voor Dynamic Access Control (Claims en Compound Authentication).

| Beleidsniveau op KDC | Gedrag van Domain Controller | Aanbevolen fase |
| --- | --- | --- |
| Not supported | KDC biedt geen FAST-ondersteuning aan | Niet aanbevolen |
| Supported | KDC gebruikt FAST als de client dit ondersteunt | Startfase uitrol |
| Always provide claims | KDC levert altijd claims en ondersteunt FAST | Bij gebruik van DAC |
| Fail unarmored authentication requests | Weigert alle Kerberos-aanvragen zonder FAST | Alleen na volledige test |

> [!VERIFIEER]
> Op Windows Server 2022 en 2025 ondersteunt de KDC Kerberos Armoring standaard zodra het beleid is geactiveerd, maar niet alle Linux-, macOS- of legacy-clients ondersteunen FAST. Schakel `Fail unarmored authentication requests` daarom nooit in zonder eerst alle niet-Windows-clients in het netwerk te inventariseren.

## Configureren en inspecteren met PowerShell

Controleer eerst of de benodigde registerwaarden via Group Policy al zijn geconfigureerd op de Domain Controllers en werkstations.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Kdc\Parameters" -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Kerberos\Parameters" -ErrorAction SilentlyContinue
```

Configureer het KDC-beleid op de `Default Domain Controllers Policy` naar `Supported` (`CbacAndArmorLevel = 1`) en activeer FAST op clients via een werkstation-GPO.

```powershell change admin
Set-GPRegistryValue -Name "Default Domain Controllers Policy" `
  -Key "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Kdc\Parameters" `
  -ValueName "EnableCbacAndArmor" -Type DWord -Value 1

Set-GPRegistryValue -Name "Default Domain Controllers Policy" `
  -Key "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Kdc\Parameters" `
  -ValueName "CbacAndArmorLevel" -Type DWord -Value 1

Set-GPRegistryValue -Name "GPO-Workstations-Kerberos-FAST" `
  -Key "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Kerberos\Parameters" `
  -ValueName "EnableCbacAndArmor" -Type DWord -Value 1
```

## Voorbeeld

Hieronder zie je de controle op `SRV-DC01` binnen `contoso.local` nadat het KDC-beleid via Group Policy is toegepast.

```text output
PS C:\> Get-GPRegistryValue -Name "Default Domain Controllers Policy" -Key "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Kdc\Parameters" | Format-Table ValueName, Value, Type

ValueName          Value Type
---------          ----- ----
EnableCbacAndArmor     1 DWord
CbacAndArmorLevel      1 DWord

PS C:\> gpupdate /force
Updating policy...
Computer Policy update has completed successfully.
User Policy update has completed successfully.

PS C:\> Test-ComputerSecureChannel -Verbose
VERBOSE: Performing the operation "Test-ComputerSecureChannel" on target "SRV-DC01".
True
```

## Veelvoorkomende fouten

- **Direct afdwingen met Fail unarmored**: Clients zonder FAST-ondersteuning (printers, NAS-systemen, Linux-servers) kunnen zich dan niet meer via Kerberos aanmelden.
- **Alleen client-GPO inschakelen**: Als de KDC-instelling op de Domain Controllers nog op `Not supported` staat, komt er geen FAST-tunnel tot stand.
- **Verbroken computeraccount-relatie**: Omdat FAST het machine-TGT als armor gebruikt, blokkeert een defect secure channel op een werkstation de beveiligde gebruikersaanmelding.
- **KDC-cache niet ververst**: Na het wijzigen van het KDC-beleid op een DC duurt het tot de volgende GPO-verversing voordat de KDC de nieuwe instelling oppakt.

## Controle achteraf

Verifieer op zowel een Domain Controller als een client dat de GPO-waarden actief zijn en controleer het System-logboek op KDC-waarschuwingen.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Kdc\Parameters" | Select-Object EnableCbacAndArmor, CbacAndArmorLevel
Get-WinEvent -FilterHashtable @{LogName="System"; ProviderName="Microsoft-Windows-Kerberos-Key-Distribution-Center"} -MaxEvents 10 -ErrorAction SilentlyContinue
```

---
id: windows-server-ad-recycle-bin-verwijderde-ou-herstellen
title: Verwijderde Organizational Unit (OU) en onderliggende objecten herstellen met AD Recycle Bin
category: windows-server
subcategory: Active Directory
description: Stappenplan om een per ongeluk verwijderde Organizational Unit inclusief alle onderliggende gebruikers, groepen en computers via Active Directory Recycle Bin terug te zetten.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Active Directory, PowerShell]
tags: [Active Directory Recycle Bin, OU herstellen, Organizational Unit, Restore-ADObject, Get-ADObject, Deleted Objects, Accidental Deletion, herstelprocedure, disaster recovery, PowerShell]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [ad-recycle-bin-objecten-herstellen, ad-gebruikers-groepen-powershell, windows-server-ad-protected-users-kerberos-effect]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een beheerder per ongeluk een complete Organizational Unit (OU) verwijdert, verdwijnen alle onderliggende sub-OU's, gebruikers, groepen en computeraccounts in één keer naar de container `CN=Deleted Objects`. Met Active Directory Recycle Bin herstel je de volledige structuur inclusief alle attributen, SID's en groepslidmaatschappen zonder een autoritatieve systeemherstelprocedure uit te voeren.

## Herstelvolgorde en spelregels

Active Directory kan een onderliggend object pas terugplaatsen als de oorspronkelijke bovenliggende container (`LastKnownParent`) weer actief bestaat. Daarom herstel je een verwijderde OU altijd van boven naar beneden.

| Stap | Doelobject | Belangrijk aandachtspunt |
| --- | --- | --- |
| 1 | Bovenliggende OU | Eerst herstellen zodat de DN opnieuw bestaat |
| 2 | Eventuele sub-OU's | Laagsgewijs van hoog naar laag herstellen |
| 3 | Gebruikers, groepen, computers | Filteren op `LastKnownParent` van de herstelde OU |
| 4 | Beveiliging en GPO-links | `ProtectedFromAccidentalDeletion` weer op `$true` zetten |

> [!VERIFIEER]
> Bij nieuwe forests op Windows Server 2022 en 2025 is de bewaartermijn `msDS-deletedObjectLifetime` standaard 180 dagen. In oudere forests die zijn geüpgraded vanaf Windows Server 2003 kan deze waarde nog op 60 dagen staan. Zodra een object de status `Recycled` bereikt, is herstel via AD Recycle Bin niet meer mogelijk.

## Herstellen met PowerShell

Controleer eerst of de optionele functie Active Directory Recycle Bin actief is en zoek de verwijderde OU op in `CN=Deleted Objects`.

```powershell safe
Get-ADOptionalFeature -Filter 'Name -like "Recycle Bin Feature"' | Select-Object Name, EnabledScopes
Get-ADObject -Filter 'ObjectClass -eq "organizationalUnit" -and Name -like "Verkoop*"' -IncludeDeletedObjects -Properties LastKnownParent, WhenChanged |
  Select-Object Name, ObjectGUID, LastKnownParent, WhenChanged
```

Herstel eerst de bovenliggende OU zelf. Bewaar de oorspronkelijke Distinguished Name zodat je daarna alle bijbehorende objecten kunt terugzetten.

```powershell change admin
$ou = Get-ADObject -Filter 'ObjectClass -eq "organizationalUnit" -and Name -like "Verkoop*"' -IncludeDeletedObjects -Properties LastKnownParent
$ou | Restore-ADObject

$herstelDN = "OU=Verkoop,DC=contoso,DC=local"
Get-ADObject -Filter 'Deleted -eq $true' -IncludeDeletedObjects -Properties LastKnownParent |
  Where-Object { $_.LastKnownParent -eq $herstelDN } |
  Restore-ADObject

Set-ADOrganizationalUnit -Identity $herstelDN -ProtectedFromAccidentalDeletion $true
```

## Voorbeeld

In het onderstaande voorbeeld op `SRV-DC01` voor `contoso.local` wordt de verwijderde OU `Verkoop` opgezocht, hersteld en gecontroleerd op onderliggende gebruikers.

```text output
PS C:\> Get-ADObject -Filter 'ObjectClass -eq "organizationalUnit" -and Name -like "Verkoop*"' -IncludeDeletedObjects -Properties LastKnownParent | Format-Table Name, ObjectGUID, LastKnownParent

Name                         ObjectGUID                           LastKnownParent
----                         ----------                           ---------------
Verkoop\0ADEL:8f3c...        8f3c21a4-7b12-4c9a-9e01-2d4f5a6b7c8d DC=contoso,DC=local

PS C:\> Get-ADObject -SearchBase "OU=Verkoop,DC=contoso,DC=local" -Filter * | Format-Table Name, ObjectClass

Name         ObjectClass
----         -----------
Verkoop      organizationalUnit
Lisa de Vries user
Tom Bakker   user
GRP-Verkoop  group
```

## Veelvoorkomende fouten

- **Onderliggende objecten eerst herstellen**: `Restore-ADObject` faalt met een foutmelding dat het bovenliggende pad niet bestaat als de OU nog niet is hersteld.
- **Geneste sub-OU's overslaan**: Als `OU=Verkoop` een sub-OU `OU=Binnendienst` bevatte, moet je eerst `OU=Verkoop`, dan `OU=Binnendienst` en pas daarna de gebruikers in `OU=Binnendienst` herstellen.
- **AD Recycle Bin nooit ingeschakeld**: Zonder vooraf ingeschakelde Recycle Bin zijn objecten direct getombstoned en mis je bij herstel bijna alle attributen en groepslidmaatschappen.
- **Beveiliging vergeten**: Na herstel staat `ProtectedFromAccidentalDeletion` niet automatisch aan wanneer dit eerder was uitgeschakeld om de OU te kunnen verwijderen.

## Controle achteraf

Controleer de herstelde OU, de beveiligingsvlag, het aantal teruggezette objecten en de gekoppelde Group Policy Objects.

```powershell safe
Get-ADOrganizationalUnit -Identity "OU=Verkoop,DC=contoso,DC=local" -Properties ProtectedFromAccidentalDeletion |
  Select-Object DistinguishedName, ProtectedFromAccidentalDeletion
Get-ADUser -SearchBase "OU=Verkoop,DC=contoso,DC=local" -Filter * | Select-Object Name, SamAccountName, Enabled
Get-GPInheritance -Target "OU=Verkoop,DC=contoso,DC=local" | Select-Object -ExpandProperty GpoLinks
```

---
id: windows-server-dns-response-policy-dns-policies
title: DNS Policies en Query Resolution Policies configureren op Windows Server
category: windows-server
subcategory: DNS
description: Laat zien hoe je met Windows Server DNS Policies naamresolutie stuurt per client-subnet, split-brain DNS inricht en ongewenste domeinen blokkeert via PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, DNS, PowerShell]
tags: [DNS Policies, Query Resolution Policy, Client Subnet, Zone Scope, Split-Brain DNS, Response Policy, Add-DnsServerQueryResolutionPolicy, DNS Server, PowerShell, naamresolutie]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [dns-server-zones-records, dhcp-scope-beheren, windows-server-dhcp-backup-restore-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met standaard DNS-zones krijgt elke client hetzelfde IP-adres terug voor een hostnaam. Met Windows Server DNS Policies kun je het DNS-antwoord laten afhangen van het bron-subnet van de client (bijvoorbeeld filiaal- of split-brain-routing), of op serverniveau schadelijke domeinen blokkeren via een Query Resolution Policy.

## Bouwstenen van DNS Policies

DNS Policies worden volledig via PowerShell beheerd en zijn opgebouwd uit losse componenten die samen een beleidsregel vormen.

| Component | PowerShell-cmdlet | Functie |
| --- | --- | --- |
| Client Subnet | `Add-DnsServerClientSubnet` | Groepeert IPv4- of IPv6-netwerken van clients |
| Zone Scope | `Add-DnsServerZoneScope` | Aparte record-set binnen een bestaande DNS-zone |
| Zone-level Policy | `Add-DnsServerQueryResolutionPolicy -ZoneName` | Stuurt queries voor een zone naar een specifieke Zone Scope |
| Server-level Policy | `Add-DnsServerQueryResolutionPolicy` | Blokkeert (`IGNORE`/`DENY`) of filtert queries voor de hele DNS-server |
| Processing Order | `-ProcessingOrder` | Bepaalt in welke volgorde overlappende regels worden geëvalueerd |

> [!VERIFIEER]
> DNS Policies, Client Subnets en Zone Scopes worden op Windows Server 2022 en 2025 niet via Active Directory gerepliceerd, ook niet bij AD-integrated zones. Rol beleidsregels daarom via een script uit op elke DNS-server in het domein (bijvoorbeeld zowel `SRV-DC01` als `SRV-DC02`).

## Configureren met PowerShell

Inspecteer eerst de bestaande subnets, zone scopes en actieve beleidsregels op de DNS-server.

```powershell safe
Get-DnsServerClientSubnet
Get-DnsServerZoneScope -ZoneName "contoso.local"
Get-DnsServerQueryResolutionPolicy -ZoneName "contoso.local"
```

Maak een Client Subnet en Zone Scope aan voor filiaal Rotterdam zodat clients uit `10.20.0.0/24` voor `app.contoso.local` het lokale server-IP `10.20.0.50` ontvangen, en voeg daarnaast een serverbrede blokkeerregel toe tegen een bekend kwaadaardig domein.

```powershell change admin
Add-DnsServerClientSubnet -Name "Sub-Rotterdam" -IPv4Subnet "10.20.0.0/24"
Add-DnsServerZoneScope -ZoneName "contoso.local" -Name "Scope-Rotterdam"

Add-DnsServerResourceRecordA -ZoneName "contoso.local" -ZoneScope "Scope-Rotterdam" `
  -Name "app" -IPv4Address "10.20.0.50"

Add-DnsServerQueryResolutionPolicy -Name "Pol-Rotterdam-App" -Action ALLOW `
  -ClientSubnet "eq,Sub-Rotterdam" -ZoneScope "Scope-Rotterdam,1" `
  -ZoneName "contoso.local" -ProcessingOrder 1

Add-DnsServerQueryResolutionPolicy -Name "Pol-Block-Malicious" -Action IGNORE `
  -FQDN "eq,*.slecht-domein.example" -ProcessingOrder 1
```

Moet een verkeerde beleidsregel direct worden teruggedraaid, verwijder deze dan gericht op naam.

```powershell danger admin
Remove-DnsServerQueryResolutionPolicy -Name "Pol-Rotterdam-App" -ZoneName "contoso.local" -Force
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01` binnen `contoso.local` toont de actieve zone-policy en de namen van de scopes.

```text output
PS C:\> Get-DnsServerQueryResolutionPolicy -ZoneName "contoso.local" | Format-Table Name, ProcessingOrder, Action, IsEnabled

Name              ProcessingOrder Action IsEnabled
----              --------------- ------ ---------
Pol-Rotterdam-App               1 ALLOW       True

PS C:\> Get-DnsServerResourceRecord -ZoneName "contoso.local" -ZoneScope "Scope-Rotterdam" -Name "app"

HostName RecordType Type Timestamp TimeToLive RecordData
-------- ---------- ---- --------- ---------- ----------
app      A          1    0         01:00:00   10.20.0.50
```

## Veelvoorkomende fouten

- **Niet repliceren naar secundaire DC's**: Als het beleid alleen op `SRV-DC01` staat en clients vragen `SRV-DC02`, krijgen ze inconsistente DNS-antwoorden terug.
- **Verkeerde ProcessingOrder**: De DNS-server stopt bij de eerste overeenkomende regel; een te brede regel op positie 1 voorkomt dat een specifiekere regel op positie 2 ooit wordt geraakt.
- **Ontbrekende records in een Zone Scope**: Een Zone Scope erft niet automatisch alle records uit de standaardscope. Voeg de benodigde records expliciet toe of koppel alleen het specifieke FQDN aan de regel.
- **Zoeken in de DNS Manager GUI**: De klassieke DNS-beheerconsole toont geen DNS Policies of Zone Scopes; gebruik altijd PowerShell om de actuele configuratie uit te lezen.

## Controle achteraf

Test de naamresolutie vanaf een client in het doel-subnet en een client in het standaard-subnet, en controleer de DNS-beleidsregels en statistieken op de server.

```powershell safe
Get-DnsServerQueryResolutionPolicy
Get-DnsServerQueryResolutionPolicy -ZoneName "contoso.local"
Resolve-DnsName -Name "app.contoso.local" -Server "SRV-DC01.contoso.local"
```

---
id: windows-server-dhcp-backup-restore-powershell
title: DHCP-serverconfiguratie en leases back-uppen en herstellen met PowerShell
category: windows-server
subcategory: DHCP
description: Beschrijft hoe je een Windows Server DHCP-database, scopes, opties en leases veilig back-upt, exporteert en herstelt met PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, DHCP, PowerShell]
tags: [DHCP, Backup-DhcpServer, Restore-DhcpServer, Export-DhcpServer, Import-DhcpServer, scopes, leases, herstel, migratie, PowerShell, Windows Server]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [dhcp-scope-beheren, dns-server-zones-records, windows-server-dns-response-policy-dns-policies]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een uitval of foutieve configuratiewijziging op een DHCP-server kan ervoor zorgen dat clients geen IP-adres meer ontvangen of dubbele IP-adressen krijgen. Met PowerShell kun je zowel een volledige databaseback-up maken voor snel lokaal herstel als een XML-export die geschikt is voor migratie of selectief scope-herstel.

## Verschil tussen Backup/Restore en Export/Import

Windows Server biedt twee verschillende cmdlet-paren voor DHCP-beveiliging en herstel. Kies de juiste methode op basis van het scenario.

| Kenmerk | Backup-DhcpServer / Restore-DhcpServer | Export-DhcpServer / Import-DhcpServer |
| --- | --- | --- |
| Bestandsformaat | Binaire databasebestanden en registerexport | Leesbaar XML-bestand |
| Beste gebruiksdoel | Snel herstel op dezelfde DHCP-server | Migratie naar nieuwe server of losse scope herstellen |
| Leases meenemen | Altijd inbegrepen | Alleen met parameter `-Leases` |
| Selectieve scope kiezen | Nee, altijd gehele server | Ja, via `-ScopeId` |
| Impact bij herstel | Overschrijft volledige database en herstart service | Kan selectief importeren en maakt optioneel noodback-up |

> [!VERIFIEER]
> Windows Server 2022 en 2025 maken standaard elke 60 minuten automatisch een lokale back-up in `C:\Windows\System32\dhcp\backup`. Bewaar daarnaast altijd een kopie op een externe locatie of netwerkshare, omdat een schijfdefect op de server anders zowel de actieve database als de lokale back-up wist.

## Back-up en export maken met PowerShell

Controleer eerst de huidige database-instellingen en actieve IPv4-scopes op de DHCP-server.

```powershell safe
Get-DhcpServerDatabase
Get-DhcpServerv4Scope | Select-Object ScopeId, Name, State, StartRange, EndRange
```

Maak daarna zowel een standaard back-up als een volledige XML-export inclusief actieve leases.

```powershell change admin
Backup-DhcpServer -ComputerName "SRV-DC01.contoso.local" -Path "C:\Backups\DHCP-Backup"

Export-DhcpServer -ComputerName "SRV-DC01.contoso.local" `
  -File "C:\Backups\DHCP-Export.xml" -Leases -Force
```

## Herstellen met PowerShell

Herstel een volledige database op dezelfde server met `Restore-DhcpServer`, of importeer een XML-export inclusief leases en voorafgaande noodback-up met `Import-DhcpServer`. Beide opdrachten overschrijven bestaande DHCP-gegevens.

```powershell danger admin
# Optie 1: Volledig herstel op dezelfde server
Restore-DhcpServer -ComputerName "SRV-DC01.contoso.local" -Path "C:\Backups\DHCP-Backup"
Restart-Service -Name DHCPServer

# Optie 2: Herstel of migratie vanuit XML-export inclusief leases
Import-DhcpServer -ComputerName "SRV-DC01.contoso.local" `
  -File "C:\Backups\DHCP-Export.xml" `
  -BackupPath "C:\Backups\DHCP-PreImport" -Leases -Force
```

## Voorbeeld

De onderstaande uitvoer op `SRV-DC01` in `contoso.local` laat zien hoe je de database-instellingen uitleest, een export maakt en de scopes na herstel controleert.

```text output
PS C:\> Get-DhcpServerDatabase

FileName            : C:\Windows\system32\dhcp\dhcp.mdb
BackupPath          : C:\Windows\system32\dhcp\backup
BackupInterval      : 60
CleanupInterval     : 60
LoggingEnabled      : True
RestoreFromBackup   : False

PS C:\> Get-DhcpServerv4Scope | Format-Table ScopeId, Name, State

ScopeId     Name            State
-------     ----            -----
10.10.0.0   LAN-Hoofdkantoor Active
10.20.0.0   LAN-Rotterdam   Active
```

## Veelvoorkomende fouten

- **Parameter `-Leases` vergeten**: Zonder `-Leases` worden alleen scopes en opties geëxporteerd of geïmporteerd. De DHCP-server kan dan al in gebruik zijnde IP-adressen opnieuw uitdelen, wat IP-conflicten veroorzaakt.
- **Back-up alleen lokaal opslaan**: Een map op `C:\` beschermt tegen beheerdersfouten, maar niet tegen uitval van de volledige server of ransomware.
- **Nieuwe DHCP-server niet geautoriseerd in AD**: Na een migratie via `Import-DhcpServer` deelt een domeingekoppelde DHCP-server pas adressen uit nadat hij met `Add-DhcpServerInDC` is geautoriseerd.
- **Conflicterende scopes bij XML-import**: Als een scope met hetzelfde `ScopeId` al bestaat zonder passende voorbereiding, mislukt de import of ontstaan ongewenste instellingen.

## Controle achteraf

Controleer na elk herstel of de DHCP-service draait, of de server is geautoriseerd in Active Directory en of zowel scopes als actieve leases zichtbaar zijn.

```powershell safe
Get-Service -Name DHCPServer | Select-Object Name, Status, StartType
Get-DhcpServerInDC
Get-DhcpServerv4Scope | Format-Table ScopeId, Name, State
Get-DhcpServerv4Lease -ScopeId 10.10.0.0 | Select-Object -First 5 IPAddress, HostName, LeaseExpiryTime
```
