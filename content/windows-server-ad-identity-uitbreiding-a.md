---
id: ad-trusts-forest-domein-concept-beheer
title: Active Directory trusts tussen domeinen en forests beheren
category: windows-server
subcategory: active-directory
description: Uitleg en beheer van vertrouwensrelaties tussen Active Directory domeinen en forests met PowerShell en netdom.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, Kerberos, PowerShell, DNS]
tags: [active-directory, ad-trust, forest-trust, external-trust, shortcut-trust, realm-trust, selective-authentication, sid-filtering, netdom, kerberos, vertrouwensrelatie, domeinbeheer]
wp: [P2-K1-W1, P2-K1-W2, P2-K2-W1]
related: [ad-ds-forest-installeren, dns-server-zones-records, ad-replicatie-repadmin-dcdiag, fileserver-agdlp-smbshare]
status: official
errorcodes: []
source: Microsoft Learn Active Directory Domain Services Trusts | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Active Directory trust (vertrouwensrelatie) maakt het mogelijk dat gebruikers uit het ene domein of forest geauthenticeerd toegang krijgen tot bronnen in een ander domein of forest. Je gebruikt trusts bij bedrijfsovernames, fusies, gescheiden beheeromgevingen of migraties tussen twee zelfstandige AD-omgevingen zonder accounts direct samen te voegen.

## Soorten trusts en eigenschappen

Elke trust heeft twee kerneigenschappen: **richting** (eenrichtings- of tweerichtingsverkeer) en **transitiviteit** (of het vertrouwen automatisch doorloopt naar onderliggende domeinen). Let op: de pijl van toegang wijst altijd tegen de richting van het vertrouwen in; het *trusted* domein bevat de gebruikers en het *trusting* domein bevat de bronnen (zoals fileservers).

| Trust-type | Transitief | Richting | Typisch gebruiksscenario |
| :--- | :--- | :--- | :--- |
| Parent-Child / Tree-Root | Ja | Tweerichtings (automatisch) | Automatisch aangemaakt binnen hetzelfde AD-forest. |
| Forest Trust | Ja | Een- of tweerichtings | Volledige samenwerking tussen twee aparte AD-forests (vereist Forest Functional Level 2003+). |
| External Trust | Nee | Een- of tweerichtings | Koppeling met één specifiek domein buiten het eigen forest zonder verdere sub-domeinen. |
| Shortcut Trust | Ja | Een- of tweerichtings | Versnelt Kerberos-authenticatiepaden tussen diep geneste domeinen in hetzelfde forest. |
| Realm Trust | Ja of nee | Een- of tweerichtings | Koppeling met een niet-Windows Kerberos v5 realm (zoals MIT Kerberos op Linux). |

> [!VERIFIEER] Controleer voor het aanmaken van een Forest Trust of het Forest Functional Level (FFL) en de ondersteunde Kerberos-encryptietypen (AES256 versus oudere RC4) op beide forests overeenkomen in Windows Server 2022 en 2025.

### Naamresolutie en beveiligingsopties

Voordat een trust kan werken, moeten Domain Controllers elkaar via DNS kunnen vinden. Gebruik hiervoor **Conditional Forwarders** of **Stub Zones** tussen beide DNS-omgevingen:

```powershell change admin
# Maak op SRV-DC01 (contoso.local) een Conditional Forwarder aan naar fabrikam.local
Add-DnsServerConditionalForwarderZone -Name "fabrikam.local" -MasterServers 10.30.10.5 -ReplicationScope "Forest"
```

Bij een externe of forest trust schakelt Windows standaard **SID Filtering** (quarantaine) in om te voorkomen dat een gecompromitteerde beheerder uit het andere forest zichzelf Enterprise Admin-SID's toekent (SID History-misbruik). Daarnaast kies je bij de authenticatiescope tussen:
- **Forest-wide / Domain-wide authentication**: alle geauthenticeerde gebruikers uit het vertrouwde forest krijgen standaard het recht om aan te melden op bronnen (mits NTFS/share-rechten dit toestaan).
- **Selective authentication**: toegang wordt standaard geweigerd tenzij op het computerobject van de doelserver expliciet het recht *Allowed to authenticate* is toegekend aan een specifieke groep.

### Trusts opvragen en aanmaken

Met de Active Directory PowerShell-module bekijk je bestaande trusts, en met `netdom` of `.NET` maak je nieuwe relaties aan en valideer je ze:

```powershell safe
# Overzicht van alle trusts in het huidige domein opvragen
Get-ADTrust -Filter * | Select-Object Name, Direction, TrustType, ForestTransitive, SelectiveAuthentication
```

```cmd change admin
REM Tweerichtings Forest Trust aanmaken en direct verifiëren vanaf SRV-DC01
netdom trust contoso.local /domain:fabrikam.local /userD:FABRIKAM\adm-trust /passwordD:* /add /twoway /forestTRANsitive:yes
netdom trust contoso.local /domain:fabrikam.local /verify
```

## Voorbeeld

Op domain controller `SRV-DC01.contoso.local` (`10.20.10.5`) controleert een systeembeheerder de ingestelde Forest Trust met partneromgeving `fabrikam.local` (`10.30.10.5`).

```powershell safe
Get-ADTrust -Identity "fabrikam.local" | Format-List Name, Source, Target, Direction, ForestTransitive, SelectiveAuthentication, SIDFilteringQuarantined
```

```text output
Name                    : fabrikam.local
Source                  : DC=contoso,DC=local
Target                  : fabrikam.local
Direction               : BiDirectional
ForestTransitive        : True
SelectiveAuthentication : True
SIDFilteringQuarantined : False
```

Omdat `SelectiveAuthentication` op `True` staat, kunnen gebruikers uit `fabrikam.local` alleen verbinding maken met fileserver `SRV-FS01.contoso.local` nadat hun groep in AD Users and Computers (met *Advanced Features* ingeschakeld) het recht *Allowed to authenticate* op computerobject `SRV-FS01` heeft gekregen.

## Veelvoorkomende fouten

- **Ontbrekende DNS Conditional Forwarders**: Zonder werkende DNS-resolutie voor SRV-records (`_ldap._tcp.dc._msdcs.fabrikam.local`) faalt het opbouwen en verifiëren van de trust direct.
- **Tijdsverschil groter dan 5 minuten**: Kerberos weigert tickets tussen forests als beide omgevingen niet synchroniseren met een betrouwbare NTP-tijdbron (`KRB_AP_ERR_SKEW`).
- **Geblokkeerde firewallpoorten tussen DC's**: Trusts vereisen onder meer TCP/UDP 53 (DNS), TCP/UDP 88 (Kerberos), TCP/UDP 389 (LDAP), TCP 445 (SMB) en TCP 135 + dynamische RPC-poorten (49152-65535).
- **Verwarren van trustrichting met toegangsrichting**: Een *Outgoing trust* vanaf `contoso.local` naar `fabrikam.local` betekent dat `contoso.local` gebruikers uit `fabrikam.local` vertrouwt om bronnen in Contoso te openen, niet andersom.

## Controle achteraf

Voer een actieve kanaaltest en replicatie-/trustcontrole uit op de betrokken domain controller:

```cmd safe
netdom trust contoso.local /domain:fabrikam.local /verify /verbose
dcdiag /test:CheckSecurityError
```

Beide controles moeten melden dat het beveiligde kanaal (*secure channel*) geldig is en dat er geen Kerberos- of RPC-fouten optreden.

---
id: ad-rodc-read-only-domain-controller
title: Read-Only Domain Controller (RODC) uitrollen en beheren
category: windows-server
subcategory: active-directory
description: Installatie, Password Replication Policy en beveiligd beheer van een Read-Only Domain Controller op nevenvestigingen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, RODC, PowerShell, DNS]
tags: [rodc, read-only-domain-controller, password-replication-policy, prp, branch-office, nevenvestiging, active-directory, krbtgt, wachtwoordcaching, credential-caching]
wp: [P2-K1-W1, P2-K1-W2, P2-K2-W1]
related: [ad-ds-forest-installeren, ad-replicatie-repadmin-dcdiag, dns-server-zones-records, ad-gebruikers-groepen-powershell]
status: official
errorcodes: []
source: Microsoft Learn Read-Only Domain Controller Planning and Deployment | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/rodc/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Read-Only Domain Controller (RODC) bevat een alleen-lezen kopie van de Active Directory-database (`ntds.dit`) en slaat standaard geen wachtwoordhashes op. Je zet een RODC in op locaties met beperkte fysieke beveiliging (zoals winkels, bouwplaatsen of kleine nevenvestigingen) met een trage of onbetrouwbare WAN-verbinding naar het hoofdkantoor.

## Architectuur en Password Replication Policy (PRP)

In tegenstelling tot een beschrijfbare Domain Controller (RWDC) accepteert een RODC geen directe wijzigingen en repliceert hij uitsluitend inkomend (unidirectioneel) vanaf een RWDC. Ook gebruikt elke RODC een eigen geïsoleerd `krbtgt_#####`-account voor het versleutelen van Kerberos-tickets.

| Eigenschap | Beschrijfbare DC (RWDC) | Read-Only DC (RODC) |
| :--- | :--- | :--- |
| AD-database (`ntds.dit`) | Lezen en schrijven | Alleen-lezen |
| Replicatierichting | Inkomend en uitgaand | Alleen inkomend vanaf RWDC + Read-Only DNS |
| Wachtwoordopslag | Alle domeinwachtwoorden | Geen, behalve expliciet toegestane PRP-accounts |
| Gevolg bij fysieke diefstal | Volledig AD-forest gecompromitteerd | Alleen gecachete vestigingsaccounts moeten gereset worden |

De **Password Replication Policy (PRP)** bepaalt van welke gebruikers en computers het wachtwoord lokaal op de RODC gecachet mag worden zodat zij ook bij een WAN-storing kunnen blijven inloggen:
- **Allowed RODC Password Replication Group**: Leden (bijvoorbeeld `GG-Vestiging-Breda`) mogen hun wachtwoord op de RODC laten cachen.
- **Denied RODC Password Replication Group**: Hoogbevoorrechte groepen (zoals `Domain Admins`, `Enterprise Admins`, `Server Operators`) staan hier standaard in; een Deny gaat altijd boven een Allow.

> [!VERIFIEER] Bij gefaseerde RODC-installatie (staged deployment) kan een lokale medewerker zonder Domain Admin-rechten de server ter plekke promoten via gedodelegeerd RODC-installatierecht (`ManagedBy`). Controleer de exacte `Install-ADDSDomainController`-parameters per Windows Server-editie.

### RODC installeren en PRP configureren

Installeer eerst de AD DS-rol op de doelserver in de nevenvestiging en promoot deze tot RODC binnen de juiste AD-site:

```powershell change admin
# Stap 1: Installeer de AD DS-rol op SRV-RODC01
Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools

# Stap 2: Promoot de server tot RODC in site 'Breda'
Install-ADDSDomainController -DomainName "contoso.local" `
    -SiteName "Breda" `
    -ReadOnlyReplica:$true `
    -InstallDns:$true `
    -DatabasePath "C:\Windows\NTDS" `
    -LogPath "C:\Windows\NTDS" `
    -SysvolPath "C:\Windows\SYSVOL" `
    -Credential (Get-Credential "CONTOSO\adm-enterprise")
```

Configureer daarna vanaf een beheerstation of RWDC welke vestigingsgroep gecachet mag worden en vul de cache eventueel vooraf (*prepopulate*):

```powershell change admin
# Voeg de vestigingsgroep toe aan de Allowed-lijst van SRV-RODC01
Add-ADDomainControllerPasswordReplicationPolicy -Identity "SRV-RODC01" -AllowedList "GG-Vestiging-Breda"

# Prepopulate het wachtwoord van een specifieke gebruiker naar SRV-RODC01 via RWDC SRV-DC01
Sync-ADObject -Object "CN=Jan Jansen,OU=Breda,DC=contoso,DC=local" -Source "SRV-DC01" -Destination "SRV-RODC01" -PasswordOnly
```

## Voorbeeld

Een beheerder controleert vanaf `SRV-DC01.contoso.local` (`10.20.10.5`) van welke accounts het wachtwoord inmiddels daadwerkelijk gecachet is op `SRV-RODC01.contoso.local` (`10.45.10.5`) in vestiging Breda.

```powershell safe
Get-ADDomainControllerPasswordReplicationPolicyUsage -Identity "SRV-RODC01" -RevealedAccounts |
    Select-Object Name, SamAccountName, ObjectClass
```

```text output
Name           SamAccountName  ObjectClass
----           --------------  -----------
Jan Jansen     j.jansen        user
Sanne de Vries s.devries       user
WKS-BRE-01     WKS-BRE-01$     computer
WKS-BRE-02     WKS-BRE-02$     computer
```

Mocht `SRV-RODC01` ooit gestolen worden uit het pand in Breda, dan verwijdert de beheerder het RODC-account in Active Directory en kiest voor de optie om alle *RevealedAccounts* (zoals hierboven getoond) plus het bijbehorende `krbtgt`-account direct een wachtwoordreset te geven.

## Veelvoorkomende fouten

- **Computeraccounts vergeten in de Allowed PRP-groep**: Als alleen gebruikers maar niet hun werkstations (`WKS-BRE-01$`) in de Allowed-groep zitten, faalt machine-authenticatie alsnog zodra de WAN-lijn wegvalt.
- **Beheerdersaccounts proberen te cachen**: Accounts die indirect lid zijn van een beheerdersgroep in de *Denied RODC Password Replication Group* worden altijd geweigerd voor caching, ook als ze in de vestigingsgroep zitten.
- **Geen AD Site en Subnet geconfigureerd**: Zonder een eigen site en subnetkoppeling in *Active Directory Sites and Services* blijven werkstations op de nevenvestiging over de WAN-verbinding aanmelden bij het hoofdkantoor.
- **Applicaties die lokaal naar LDAP willen schrijven**: Software op de nevenvestiging die geen *LDAP referrals* ondersteunt om schrijfacties door te sturen naar een RWDC, werkt niet goed tegen een RODC.

## Controle achteraf

Controleer of de server daadwerkelijk als Read-Only draait en of de inkomende replicatie foutloos verloopt:

```powershell safe
Get-ADDomainController -Identity "SRV-RODC01" | Select-Object Name, Site, IsReadOnly, IsGlobalCatalog, IPv4Address
repadmin /showrepl SRV-RODC01
```

`IsReadOnly` moet op `True` staan en `repadmin /showrepl` moet `0` fouten tonen voor alle inkomende naamcontexten.

---
id: ad-backup-system-state-authoritative-restore
title: Active Directory System State back-up en Authoritative Restore uitvoeren
category: windows-server
subcategory: active-directory
description: Procedure voor het veiligstellen van Active Directory System State en het gezaghebbend terugzetten van verwijderde AD-objecten in DSRM.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, Windows Server Backup, wbadmin, ntdsutil]
tags: [system-state, authoritative-restore, non-authoritative-restore, dsrm, ntdsutil, wbadmin, ad-recycle-bin, tombstone-lifetime, disaster-recovery, active-directory]
wp: [B1-K2-W1, P2-K2-W1, P2-K2-W2]
related: [windows-server-backup-wbadmin, ad-fsmo-rollen-netdom-ntdsutil, ad-replicatie-repadmin-dcdiag, ad-gebruikers-groepen-powershell]
status: official
errorcodes: []
source: Microsoft Learn Backing up and Restoring Active Directory | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/ad-forest-recovery-guide | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer per ongeluk een volledige Organizational Unit (OU) of honderden groepslidmaatschappen zijn verwijderd en de **Active Directory Recycle Bin** niet was ingeschakeld (of wanneer SYSVOL/databasecorruptie optreedt), gebruik je een System State back-up. Afhankelijk van de oorzaak kies je tussen een niet-gezaghebbende of een gezaghebbende herstelactie (*Authoritative Restore*).

## Herstelmethoden vergeleken

| Methode | Wanneer gebruiken | Werking bij replicatie | Reboot in DSRM nodig |
| :--- | :--- | :--- | :--- |
| AD Recycle Bin | Per ongeluk verwijderde gebruikers, groepen of OU's | Direct online herstel met behoud van alle attributen en groepslidmaatschappen | Nee |
| Non-Authoritative Restore | Eén DC heeft een corrupte schijf of defecte `ntds.dit` | Back-up wordt teruggezet en daarna bijgewerkt met nieuwere wijzigingen van andere DC's | Ja |
| Authoritative Restore | Verwijderde OU/objecten zijn al naar alle andere DC's gerepliceerd (en geen Recycle Bin actief) | Verhoogt het versienummer (USN) van gemarkeerde objecten zodat ze terugrepliceren naar alle andere DC's | Ja |

> [!VERIFIEER] Een System State back-up mag nooit ouder zijn dan de *Tombstone Lifetime* van het forest (standaard 180 dagen in moderne Windows Server-versies). Oudere back-ups terugzetten veroorzaakt *lingering objects* en wordt door `wbadmin` geweigerd.

### Stap 1: System State back-up maken

Installeer *Windows Server Backup* en schrijf de System State (inclusief `ntds.dit`, SYSVOL en het register) naar een toegewezen schijf of apart volume:

```powershell change admin
# Installeer Windows Server Backup indien nog niet aanwezig
Install-WindowsFeature -Name Windows-Server-Backup

# Controleer het DSRM-wachtwoord of stel dit vooraf opnieuw in via ntdsutil als het onbekend is
wbadmin start systemstatebackup -backuptarget:E: -quiet
```

### Stap 2: Opstarten in DSRM en Non-Authoritative Restore draaien

Om de AD-database offline te kunnen overschrijven, herstart je de Domain Controller in **Directory Services Restore Mode (DSRM)** en log je lokaal in met `.\Administrator` en het DSRM-wachtwoord:

```cmd change admin
REM Zet de server op opstarten in DSRM en herstart direct
bcdedit /set safeboot dsrepair
shutdown /r /t 0
```

Na het inloggen in DSRM zoek je de juiste back-upversie op en voer je eerst een reguliere (non-authoritative) System State restore uit:

```cmd change admin
wbadmin get versions -backuptarget:E:
wbadmin start systemstaterestore -version:12/01/2026-02:00 -backuptarget:E: -quiet
```

### Stap 3: Objecten Authoritative markeren met ntdsutil

Herstart de server **nog niet** naar de normale modus als je verwijderde objecten wilt terughalen, maar open direct na de `wbadmin`-restore (of na een reboot terug in DSRM als `wbadmin` daarom vraagt) `ntdsutil` om de verwijderde OU gezaghebbend te maken:

```cmd change admin
ntdsutil "activate instance ntds" "authoritative restore" "restore subtree OU=Verkoop,DC=contoso,DC=local" quit quit
bcdedit /deletevalue safeboot
shutdown /r /t 0
```

## Voorbeeld

Op `SRV-DC01.contoso.local` (`10.20.10.5`) is de volledige OU `OU=Verkoop,DC=contoso,DC=local` verwijderd terwijl de AD Recycle Bin nog uitstond. De beheerder heeft in DSRM de System State van vannacht teruggezet en voert nu `authoritative restore` uit.

```cmd change admin
ntdsutil "activate instance ntds" "authoritative restore" "restore subtree OU=Verkoop,DC=contoso,DC=local" quit quit
```

```text output
Active instance set to "ntds".
authoritative restore: restore subtree OU=Verkoop,DC=contoso,DC=local
Opening DIT database... Done.
The current time is 12-01-26 22:45.12.
Most recent database update occured at 12-01-26 01:58.40.
Increasing attribute version numbers by 100000.
Counting records that need updating...
Records found: 0000000048
Done.
Updating records...
Records remaining: 0000000000
Done.
Successfully updated 48 records.
The following text file with a list of back-linked attributes has been created:
ar_20261201-224512_links.txt
Authoritative Restore completed successfully.
```

Merk het gegenereerde `.ldf`- of `.txt`-bestand voor *back-linked attributes* op: als gebruikers uit `OU=Verkoop` lid waren van groepen buiten deze OU (zoals `CN=DL-Fileshare-Verkoop,OU=Groepen,DC=contoso,DC=local`), herstel je die groepslidmaatschappen na het normaal opstarten door het gegenereerde LDIF-bestand met `ldifde -i -k -f ...` te importeren.

## Veelvoorkomende fouten

- **Vergeten `safeboot` uit te schakelen**: Zolang `bcdedit /deletevalue safeboot` niet is uitgevoerd, blijft de server na elke herstart terugkeren in DSRM en komt AD DS niet online.
- **DSRM-wachtwoord onbekend bij een calamiteit**: Zonder geldig DSRM-wachtwoord kun je niet lokaal aanmelden in DSRM; test of synchroniseer dit wachtwoord periodiek vooraf met `ntdsutil` (`set dsrm password`).
- **Authoritative restore uitvoeren op het hele domein**: Markeer nooit `DC=contoso,DC=local` als authoritative; hiermee draai je alle wachtwoordwijzigingen en computeraccount-wachtwoorden van het hele bedrijf terug, waardoor werkstations hun domeinvertrouwen verliezen.
- **AD Recycle Bin niet preventief inschakelen**: In 95% van de gevallen voorkomt `Enable-ADOptionalFeature 'Recycle Bin Feature'` dat een tijdrovende DSRM-herstelprocedure überhaupt nodig is.

## Controle achteraf

Controleer zodra de DC weer normaal is opgestart of de herstelde OU aanwezig is en naar andere Domain Controllers repliceert:

```powershell safe
Get-ADOrganizationalUnit -Identity "OU=Verkoop,DC=contoso,DC=local"
Get-ADUser -Filter * -SearchBase "OU=Verkoop,DC=contoso,DC=local" | Measure-Object
repadmin /syncall /AdeP
```

Het verwachte aantal gebruikers (bijvoorbeeld 47 accounts in de OU) moet zichtbaar zijn op zowel `SRV-DC01` als op replicatiepartner `SRV-DC02`.

---
id: ad-schema-uitbreiden-attributen-concept
title: Active Directory Schema uitbreiden en aangepaste attributen beheren
category: windows-server
subcategory: active-directory
description: Concept, risico's en werkwijze voor het veilig uitbreiden van het Active Directory Schema op de Schema Master.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, LDAP, PowerShell, LDIFDE]
tags: [ad-schema, schema-master, schema-admins, adprep, ldifde, schmmgmt, custom-attribute, oid, forestprep, active-directory, objectclass, attributeschema]
wp: [P2-K1-W1, P2-K1-W2, P2-K2-W2]
related: [ad-fsmo-rollen-netdom-ntdsutil, ad-backup-system-state-authoritative-restore, ad-replicatie-repadmin-dcdiag, ad-ds-forest-installeren]
status: official
errorcodes: []
source: Microsoft Learn Active Directory Schema | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/schema | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het Active Directory Schema definieert voor het hele forest welke objectklassen (zoals `user`, `computer`, `group`) en attributen (zoals `mail`, `employeeID`, `telephoneNumber`) mogen bestaan en aan welk formaat zij moeten voldoen. Je breidt het schema uit bij de introductie van nieuwe Windows Server-versies (`adprep /forestprep`), Microsoft-producten (zoals Exchange Server of LAPS/SCCM) of maatwerkintegraties voor HR-systemen.

## Werking, randvoorwaarden en onomkeerbaarheid

Er is slechts **één enkel schema per AD-forest**, dat naar elke Domain Controller in het forest wordt gerepliceerd. Wijzigingen kunnen uitsluitend worden doorgevoerd op de Domain Controller die de **Schema Master** FSMO-rol bezit, door een account dat lid is van de groep **Schema Admins**.

| Kenmerk | Toelichting voor beheer |
| :--- | :--- |
| Bereik (Scope) | Forest-breed; elke schemawijziging beïnvloedt alle domeinen en Global Catalogs in het forest. |
| Verwijderbaarheid | **Onomkeerbaar**: klassen en attributen kunnen nooit meer uit het schema worden verwijderd, alleen gedeactiveerd (`isDefunct: TRUE`). |
| Unieke identificatie | Elk attribuut en elke klasse vereist een wereldwijd unieke X.500 Object Identifier (OID), uitgegeven door IANA of een geregistreerde bedrijfs-tak. |
| Global Catalog (PAS) | Attributen met *Partial Attribute Set* (`isMemberOfPartialAttributeSet: TRUE`) repliceren naar alle Global Catalogs; wees hier spaarzaam mee om replicatiestormen te voorkomen. |

> [!VERIFIEER] Controleer voordat je een custom attribuut aanmaakt altijd eerst of bestaande standaardattributen zoals `employeeID`, `employeeNumber`, `division` of `extensionAttribute1`..`15` al volstaan. Dit voorkomt onnodige en permanente schema-vervuiling.

### Voorbereiding en uitvoering van een schema-uitbreiding

Volg in een productieomgeving altijd een vaste wijzigingsprocedure:
1. Test de exacte uitbreiding (`.ldf`-bestand of `adprep`) eerst in een geïsoleerde testomgeving met een kopie van het productieschema.
2. Maak een actuele **System State back-up** van de Schema Master.
3. Koppel de Schema Master tijdelijk los van uitgaande replicatie tijdens de wijziging, zodat bij een fout de server niet met de rest van het forest synchroniseert.
4. Voeg het beheeraccount alleen voor de duur van de wijziging toe aan `Schema Admins` en verwijder het direct daarna weer.

```powershell safe
# Controleer welke DC de Schema Master is en welke huidige schemaversie actief is
$schemaMaster = (Get-ADForest).SchemaMaster
$schemaPath = (Get-ADRootDSE).schemaNamingContext
Get-ADObject -Identity $schemaPath -Properties objectVersion |
    Select-Object @{Name="SchemaMaster";Expression={$schemaMaster}}, objectVersion
```

Veelvoorkomende `objectVersion`-waarden ter referentie: `87` = Windows Server 2016, `88` = Windows Server 2019/2022, en `91` = Windows Server 2025.

Voor het handmatig beheren via de grafische MMC-snap-in (*Active Directory Schema*) moet eerst eenmalig de benodigde DLL geregistreerd worden, en voor geautomatiseerde uitbreidingen gebruik je `adprep` of `ldifde`:

```cmd change admin
REM Registreer de Active Directory Schema MMC snap-in op de beheerserver
regsvr32 schmmgmt.dll

REM Schakel uitgaande replicatie op Schema Master SRV-DC01 tijdelijk uit voor de wijziging
repadmin /options SRV-DC01 +DISABLE_OUTBOUND_REPL

REM Importeer een gecontroleerd LDIF-schemabestand (vervang DC=X door het eigen domeinpad)
ldifde -i -f C:\Temp\hr-custom-badge.ldf -c "DC=X" "DC=contoso,DC=local" -v -j C:\Temp\Logs

REM Herstel uitgaande replicatie nadat het logboek op 0 fouten is gecontroleerd
repadmin /options SRV-DC01 -DISABLE_OUTBOUND_REPL
```

## Voorbeeld

Een beheerder controleert op Schema Master `SRV-DC01.contoso.local` (`10.20.10.5`) of de upgrade naar Windows Server 2025 met `adprep /forestprep` geslaagd is en of het nieuwe HR-attribuut `contosoBadgeHash` actief in het schema staat.

```powershell safe
$schemaNC = (Get-ADRootDSE).schemaNamingContext
Get-ADObject -Identity $schemaNC -Properties objectVersion | Select-Object DistinguishedName, objectVersion
Get-ADObject -SearchBase $schemaNC -Filter "lDAPDisplayName -eq 'contosoBadgeHash'" -Properties attributeID, oMSyntax, isDefunct |
    Select-Object Name, lDAPDisplayName, attributeID, isDefunct
```

```text output
DistinguishedName                           objectVersion
-----------------                           -------------
CN=Schema,CN=Configuration,DC=contoso,DC=local         91

Name              lDAPDisplayName  attributeID               isDefunct
----              ---------------  -----------               ---------
contoso-BadgeHash contosoBadgeHash 1.3.6.1.4.1.99999.1.1.24  False
```

De waarde `objectVersion : 91` bevestigt het Windows Server 2025-schemaniveau, en `isDefunct : False` laat zien dat het attribuut actief en bruikbaar is binnen het forest.

## Veelvoorkomende fouten

- **Uitvoeren vanaf een DC die niet de Schema Master is**: `adprep /forestprep` en `ldifde`-schema-imports mislukken direct als ze niet tegen de actuele Schema Master FSMO-houder worden uitgevoerd.
- **Zelfbedachte OID's gebruiken**: Een willekeurig verzonnen OID kan botsen met toekomstige Microsoft- of applicatie-updates, waardoor upgrades van AD of Exchange vastlopen.
- **Permanent lid blijven van Schema Admins**: `Schema Admins` hoort buiten geplande onderhoudsvensters volledig leeg te zijn om onbedoelde of kwaadaardige forest-brede wijzigingen te blokkeren.
- **Geen System State back-up en replicatiepauze toepassen**: Zodra een foutieve schema-uitbreiding naar andere DC's is gerepliceerd, is alleen nog een volledige *Forest Recovery* in staat om het oude schema terug te brengen.

## Controle achteraf

Controleer na het inschakelen van uitgaande replicatie of de `Schema`-partitie zonder fouten naar alle overige Domain Controllers in het forest is gerepliceerd:

```cmd safe
repadmin /showrepl * "CN=Schema,CN=Configuration,DC=contoso,DC=local"
dcdiag /test:KnowsOfRoleHolders
```

Alle Domain Controllers moeten `Last attempt @ ... was successful` rapporteren voor de `CN=Schema`-partitie en dezelfde `objectVersion` tonen.
