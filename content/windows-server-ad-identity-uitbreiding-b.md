---
id: ad-delegation-of-control-ou-rechten
title: Active Directory Delegation of Control en OU-rechten beheren
category: windows-server
subcategory: active-directory
description: Delegeer specifieke beheertaken op Organizational Units aan beveiligingsgroepen via de Delegation of Control Wizard, dsacls en PowerShell zonder Domain Admin-rechten uit te delen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, PowerShell, dsacls, RBAC]
tags: [delegation of control, ou rechten, active directory acl, dsacls, least privilege, wachtwoord reset delegeren, servicedesk rechten, rbac, ad-drive, security descriptor]
wp: [B1-K2-W1, P2-K1-W2, P2-K2-W1]
related: [ad-gebruikers-groepen-powershell, fileserver-agdlp-smbshare, gpo-beheer-powershell, windows-server-ad-audit-wijzigingen-traceren]
status: official
errorcodes: []
source: Microsoft Learn - Delegating Administration in AD DS | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/delegating-administration | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Delegation of Control om beheertaken (zoals wachtwoorden resetten, accounts ontgrendelen of werkstations lid maken van het domein) op een specifieke Organizational Unit (OU) toe te wijzen aan een servicedesk- of afdelingsbeheergroep. Zo pas je het Least Privilege-principe toe en voorkom je dat medewerkers lid hoeven te worden van `Domain Admins` of `Account Operators`.

## Kernconcepten en veelgebruikte delegatierechten

Wijs OU-rechten altijd toe aan een **Domain Local-groep** (volgens het AGDLP-model), bijvoorbeeld `DL-AD-Servicedesk-WachtwoordReset`, en maak de Global-groep van het team daarvan lid. Elk recht wordt opgeslagen als een Access Control Entry (ACE) in de Discretionary Access Control List (DACL) van de OU.

| Taak | AD-recht / Extended Right | Doelobject (Descendant) | Richtlijn |
| :--- | :--- | :--- | :--- |
| Wachtwoord resetten | `Reset Password` (Extended Right) + schrijf-recht op `pwdLastSet` | `user` objecten | Combineer met `pwdLastSet` zodat verplichte wijziging werkt |
| Account ontgrendelen | Read/Write `lockoutTime` | `user` objecten | Geef alleen toegang tot deze eigenschap, niet `WriteAllProperties` |
| Werkstation joinen | `Create/Delete Computer objects` | `computer` objecten | Delegeer op een specifieke `OU=Workstations` in plaats van de domeinroot |
| Groepslidmaatschap | Read/Write `member` | `group` objecten | Beperk tot een eigen OU met applicatie- of afdelingsgroepen |
| GPO's koppelen | Read/Write `gPLink` en `gPOptions` | OU zelf (`This object`) | Laat GPO-creatie apart beheren in Group Policy Management |

> [!VERIFIEER] De GUID's voor specifieke schema-attributen en extended rights zijn standaard in AD DS, maar aangepaste schema-uitbreidingen (zoals LAPS of Windows LAPS attributen `msLAPS-Password`) hebben eigen GUID's en cmdlets zoals `Set-LapsADReadPasswordPermission` vanaf Windows Server 2019 KB5025229 en Server 2022/2025.

Voor een eenmalige delegatie kan ook de grafische wizard: open *Active Directory Users and Computers*, zet via *Beeld* de *Geavanceerde functies* aan (nodig voor het tabblad Beveiliging), klik met rechts op de OU, kies **Delegate Control**, selecteer de groep (nooit losse gebruikers) en kies een standaardtaak zoals *Reset user passwords and force password change at next logon* of een aangepaste taak. Leg elke delegatie vast (groep, OU, taken) en review ze periodiek; verouderde delegaties zijn een bekende bron van rechtenoverschot.

## Stappenplan via CLI (`dsacls`) en PowerShell

Hoewel de grafische **Delegation of Control Wizard** in `dsa.msc` handig is voor eenmalige taken, biedt `dsacls.exe` een reproduceerbare en scriptbare methode voor standaardrechten.

### 1. Bestaande ACL op een OU uitlezen

Controleer eerst welke rechten er al op de OU staan voordat je wijzigingen doorvoert:

```powershell safe
Import-Module ActiveDirectory
$ouPath = "AD:\OU=Medewerkers,OU=Vestiging-Utrecht,DC=contoso,DC=local"
(Get-Acl -Path $ouPath).Access |
    Where-Object { $_.IsInherited -eq $false } |
    Select-Object IdentityReference, ActiveDirectoryRights, AccessControlType, InheritedObjectType
```

### 2. Wachtwoord-reset en account-unlock delegeren met `dsacls`

Voer onderstaande commando's uit vanaf een beheerwerkstation of Domain Controller om een servicedeskgroep rechten te geven op alle onderliggende `user`-objecten (`-I:S` betekent overerving naar specifieke subobjecten):

```powershell change admin
$ouDN = "OU=Medewerkers,OU=Vestiging-Utrecht,DC=contoso,DC=local"
$groep = "CONTOSO\DL-AD-Servicedesk-Users"

# Extended Right: Reset Password op onderliggende user-objecten
dsacls $ouDN /I:S /G "${groep}:CA;Reset Password;user"

# Read en Write op pwdLastSet (nodig voor 'User must change password at next logon')
dsacls $ouDN /I:S /G "${groep}:RPWP;pwdLastSet;user"

# Read en Write op lockoutTime (nodig om vergrendelde accounts vrij te geven)
dsacls $ouDN /I:S /G "${groep}:RPWP;lockoutTime;user"
```

### 3. Computer-join rechten delegeren op een Werkstation-OU

Geef werkplekbeheerders het recht om computeraccounts aan te maken in een specifieke OU:

```powershell change admin
$compOU = "OU=Werkstations,OU=Vestiging-Utrecht,DC=contoso,DC=local"
$joinGroep = "CONTOSO\DL-AD-Werkplek-Join"

dsacls $compOU /I:T /G "${joinGroep}:CC;computer"
dsacls $compOU /I:S /G "${joinGroep}:RPWPCRCCDCLCLORCWOWDSDDTSW;computer"
```

## Voorbeeld

Op `DC-01.contoso.local` krijgt de groep `CONTOSO\DL-AD-Servicedesk-Users` rechten om wachtwoorden te resetten in `OU=Medewerkers,OU=Vestiging-Utrecht,DC=contoso,DC=local`. Na het uitvoeren van `dsacls` toont de controle van expliciete rechten het volgende resultaat:

```text output
Access list:
Effective Permissions on this object are:
Allow CONTOSO\DL-AD-Servicedesk-Users     SPECIAL ACCESS for user
                                          Reset Password
Allow CONTOSO\DL-AD-Servicedesk-Users     SPECIAL ACCESS for user
                                          READ PROPERTY
                                          WRITE PROPERTY
                                          pwdLastSet
Allow CONTOSO\DL-AD-Servicedesk-Users     SPECIAL ACCESS for user
                                          READ PROPERTY
                                          WRITE PROPERTY
                                          lockoutTime
The command completed successfully
```

## Veelvoorkomende fouten

- **Rechten rechtstreeks op een individuele gebruiker zetten:** Wanneer de medewerker van functie wisselt, blijven verborgen ACL's achter in AD. Delegeer uitsluitend aan beveiligingsgroepen.
- **Alleen `Reset Password` delegeren zonder `pwdLastSet`:** De servicedesk kan het wachtwoord dan wel wijzigen, maar krijgt een `Access is denied`-fout zodra het vinkje *User must change password at next logon* aan staat.
- **Delegatie toepassen op beheerdersaccounts (`AdminSDHolder`-conflict):** Accounts in beschermde groepen (zoals `Domain Admins`) krijgen elk uur hun ACL overschreven door het `SDProp`-proces vanuit `CN=AdminSDHolder,CN=System`. Gedelegeerde servicedeskrechten werken daar bewust niet op.
- **`Full Control` of `GenericAll` op een OU uitdelen:** Hiermee kan de groep ook groepen aanmaken, rechten aanpassen of computer- en serviceaccounts overnemen (risico op privilege escalation).
- **Overerving uitgeschakeld op een onderliggende OU:** De gedelegeerde rechten komen daar niet aan; controleer `IsInherited` en de geavanceerde beveiligingsinstellingen van die OU.

## Controle achteraf

Test de delegatie altijd met een testbeheeraccount dat lid is van de gedelegeerde groep (en géén lid van `Domain Admins`), of controleer de effectieve niet-geërfde ACE's:

```powershell safe
dsacls "OU=Medewerkers,OU=Vestiging-Utrecht,DC=contoso,DC=local" | Select-String "DL-AD-Servicedesk" -Context 0,3
```
---
id: ad-sysvol-netlogon-dfsr-troubleshooting
title: SYSVOL en NETLOGON DFSR-replicatie troubleshooten
category: windows-server
subcategory: active-directory
description: Spoor ontbrekende SYSVOL- en NETLOGON-shares of vastgelopen DFSR-replicatie tussen Domain Controllers op en herstel deze veilig zonder dataverlies.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, DFSR, SYSVOL, PowerShell, Group Policy]
tags: [sysvol, netlogon, dfsr, dfs replication, dfsrdiag, msdfsr-subscriber, gpo sync fout, event 4012, event 4612, non-authoritative restore, authoritative restore, dcdiag netlogons]
wp: [B1-K3-W2, P2-K2-W2]
related: [ad-replicatie-repadmin-dcdiag, dfs-namespaces-en-replicatie, gpo-beheer-powershell, windows-server-backup-wbadmin]
status: official
errorcodes: []
source: Microsoft Learn - Force authoritative and non-authoritative sync for DFSR SYSVOL | https://learn.microsoft.com/en-us/troubleshoot/windows-server/group-policy/force-authoritative-and-non-authoritative-synchronization | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer clients foutmeldingen krijgen bij het ophalen van Group Policy Objects (`gpt.ini` niet bereikbaar), een nieuwe of herstelde Domain Controller geen `SYSVOL`- en `NETLOGON`-shares publiceert, of wijzigingen in GPO-bestanden niet meer synchroniseren tussen Domain Controllers.

## Diagnose-overzicht en DFSR-statuscodes

Sinds Windows Server 2019 worden alle nieuwe domeinen uitsluitend met **DFS Replication (DFSR)** voor `SYSVOL` opgebouwd (FRS is verwijderd). Elke Domain Controller houdt de status van de `Domain System Volume`-replicatiegroep bij in WMI/CIM. Pas in status `4` publiceert de Netlogon-service de shares `SYSVOL` en `NETLOGON`.

| DFSR State Code | Naam | Betekenis |
| :--- | :--- | :--- |
| `0` | Uninitialized | Initiële status; DFSR is nog niet begonnen |
| `1` | Initialized | Database aangemaakt, wacht op initiële sync |
| `2` | Initial Sync | Haalt voor het eerst SYSVOL op van een partner-DC |
| `3` | Auto Recovery | Herstelt na onverwachte shutdown of journal wrap |
| `4` | Normal | Gezond; `SYSVOL` en `NETLOGON` zijn actief en gedeeld |
| `5` | In Error | Fout opgetreden; controleer het `DFS Replication` eventlog |

> [!VERIFIEER] Een **Authoritative Restore** (`msDFSR-Options = 1`) overschrijft de SYSVOL-inhoud van *alle* andere Domain Controllers in het domein met die van de gekozen bron-DC. Gebruik in 95 procent van de gevallen eerst een **Non-Authoritative Restore** op alleen de defecte DC, tenzij alle DC's vastzitten in Event ID `4012` (langdurige verbreking voorbij `MaxOfflineTimeInDays`).

## Stappenplan voor diagnose en herstel

### 1. Shares, DFSR-status en eventlogs controleren

Controleer op de betrokken Domain Controllers of de shares bestaan, welke DFSR-status actief is en of er een replicatie-achterstand (backlog) aanwezig is:

```powershell safe
# Controleer of SYSVOL en NETLOGON gepubliceerd zijn
Get-SmbShare -Name SYSVOL, NETLOGON -ErrorAction SilentlyContinue

# Lees de huidige DFSR SYSVOL-status uit (moet State = 4 zijn)
Get-CimInstance -Namespace "root\microsoftdfs" -ClassName DfsrReplicatedFolderInfo |
    Select-Object ReplicatedFolderName, State

# Controleer recente kritieke DFSR-events (zoals 4012, 2213, 4602, 4604, 5002)
Get-WinEvent -LogName "DFS Replication" -MaxEvents 15 |
    Where-Object { $_.LevelDisplayName -in "Error","Warning","Information" } |
    Format-Table TimeCreated, Id, LevelDisplayName, Message -Wrap
```

Controleer ook met `dcdiag` en `dfsrdiag` de algemene status tussen twee specifieke DC's:

```powershell safe
dcdiag /test:netlogons /test:dfsevent /s:DC-02.contoso.local
dfsrdiag Backlog /RgName:"Domain System Volume" /RfName:"SYSVOL Share" /SendingMember:DC-01 /ReceivingMember:DC-02
```

### 2. Non-Authoritative SYSVOL-sync uitvoeren (één defecte DC herstellen)

Als `DC-01` gezond is en actuele GPO's bevat, maar `DC-02` vastloopt of achterloopt, herstel je `DC-02` non-authoritative via AD-attributen en `dfsrdiag PollAD`:

```powershell change admin
# Stap A: Schakel de SYSVOL-subscription van de defecte DC (DC-02) tijdelijk uit in AD
$subDN = "CN=SYSVOL Subscription,CN=Domain System Volume,CN=DFSR-LocalSettings,CN=DC-02,OU=Domain Controllers,DC=contoso,DC=local"
Set-ADObject -Identity $subDN -Replace @{'msDFSR-Enabled'=$false}

# Forceer AD-replicatie en laat DC-02 de DFSR-configuratie inlezen (wacht op Event ID 4114)
repadmin /syncall /AdeP
Invoke-Command -ComputerName DC-02.contoso.local -ScriptBlock { dfsrdiag PollAD }

# Stap B: Schakel de subscription weer in
Set-ADObject -Identity $subDN -Replace @{'msDFSR-Enabled'=$true}
repadmin /syncall /AdeP
Invoke-Command -ComputerName DC-02.contoso.local -ScriptBlock { dfsrdiag PollAD }
```

Zodra Event ID `4604` in het `DFS Replication`-logboek van `DC-02` verschijnt, is de non-authoritative synchronisatie voltooid.

## Voorbeeld

Op `DC-02.contoso.local` ontbreekt de `NETLOGON`-share na een langdurige netwerkstoring met `DC-01.contoso.local` (`10.20.10.5`). Na diagnose blijkt State `5` actief te zijn; na de non-authoritative reset verschijnt de normale status weer:

```text output
PS C:\> Get-CimInstance -Namespace "root\microsoftdfs" -ClassName DfsrReplicatedFolderInfo | Select-Object ReplicatedFolderName, State

ReplicatedFolderName State
-------------------- -----
SYSVOL Share             4

PS C:\> dfsrdiag Backlog /RgName:"Domain System Volume" /RfName:"SYSVOL Share" /SendingMember:DC-01 /ReceivingMember:DC-02
No Backlog - member <DC-02> is in sync with partner <DC-01>

Operation Succeeded
```

## Veelvoorkomende fouten

- **Handmatig bestanden kopiëren naar `C:\Windows\SYSVOL\domain` zonder DFSR-sync:** Dit veroorzaakt conflicten in de DFSR-database en lost het niet-publiceren van de `SYSVOL`-share (`Netlogon` registervlag `SysvolReady`) niet op.
- **DFSR proberen te repareren terwijl AD- en DNS-replicatie kapot zijn:** DFSR haalt zijn eigen topologie en `msDFSR-Enabled` status op uit Active Directory. Los altijd eerst fouten in `repadmin /replsummary` en DNS op.
- **Authoritative restore uitvoeren op een lege of verouderde DC:** Als je `msDFSR-Options = 1` zet op een DC met een lege `Policies`-map, worden alle GPO-bestanden op de overige Domain Controllers verplaatst naar `PreExisting` en vallen groepsbeleidsinstellingen domeinbreed weg.
- **Niet wachten op Event ID `4114` tussen uitschakelen en inschakelen:** Als je `msDFSR-Enabled` te snel terugzet naar `$true` voordat `dfsrdiag PollAD` de uitschakeling heeft gezien, negeert DFSR de herinitialisatie.

## Controle achteraf

Verifieer op alle Domain Controllers dat zowel de shares aanwezig zijn als het aantal GPO-mappen in `SYSVOL\sysvol\contoso.local\Policies` overeenkomt:

```powershell safe
Invoke-Command -ComputerName DC-01, DC-02 -ScriptBlock {
    [PSCustomObject]@{
        DC          = $env:COMPUTERNAME
        Shares      = (Get-SmbShare -Name SYSVOL, NETLOGON -ErrorAction SilentlyContinue).Name -join ","
        PolicyCount = (Get-ChildItem "\\$env:COMPUTERNAME\SYSVOL\contoso.local\Policies" -Directory).Count
    }
}
```
---
id: ad-kerberos-spn-setspn-delegation-beheer
title: Kerberos SPN-registratie met setspn en Delegation beheren
category: windows-server
subcategory: active-directory
description: Registreer en controleer Service Principal Names met setspn en configureer veilige Constrained of Resource-Based Constrained Delegation voor applicatieservices.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, Kerberos, setspn, PowerShell, gMSA]
tags: [kerberos, spn, service principal name, setspn, duplicate spn, ntlm fallback, constrained delegation, rbcd, unconstrained delegation, klist, gmsa, sql server spn, http spn]
wp: [B1-K2-W1, P2-K1-W2, P2-K2-W2]
related: [ad-delegation-of-control-ou-rechten, adcs-enterprise-ca-concept-installatie, windows-server-ad-audit-wijzigingen-traceren, dns-server-zones-records]
status: official
errorcodes: []
source: Microsoft Learn - Kerberos Constrained Delegation Overview | https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-constrained-delegation-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `setspn` en Kerberos Delegation-beheer wanneer een netwerkdienst (zoals IIS, SQL Server of een interne webapplicatie) draait onder een eigen serviceaccount of Group Managed Service Account (gMSA) en Single Sign-On (Kerberos) moet werken, of wanneer een front-end webserver namens de ingelogde gebruiker moet doorverbinden naar een back-end database (*double-hop* scenario).

## Overzicht van SPN's en Kerberos Delegation-vormen

Een **Service Principal Name (SPN)** koppelt een dienst en hostnaam (bijv. `HTTP/intranet.contoso.local`) uniek aan één AD-account zodat de Key Distribution Center (KDC) het juiste service-ticket kan versleutelen. Wanneer een front-end dienst namens de gebruiker een back-end dienst aanroept, is **Kerberos Delegation** nodig.

| Delegatievorm | AD-attribuut | Beveiligingsadvies |
| :--- | :--- | :--- |
| **Unconstrained Delegation** | `TrustedForDelegation = $true` | **Afgeraden / vermijden:** bewaart het volledige TGT van elke inloggende gebruiker in LSASS-geheugen |
| **Constrained Delegation (KCD)** | `msDS-AllowedToDelegateTo` op front-end | Veilig voor specifieke doel-SPN's binnen hetzelfde domein; ingesteld door een Domain Admin |
| **Resource-Based KCD (RBCD)** | `msDS-AllowedToActOnBehalfOfOtherIdentity` op back-end | Modernste aanpak; de eigenaar van de back-end resource bepaalt welke front-end mag delegeren en werkt over trusts |

> [!VERIFIEER] Wanneer je voor een website een DNS **CNAME-alias** gebruikt, vragen sommige oudere browsers of HTTP-clients een SPN aan op basis van de onderliggende **A-record hostnaam** in plaats van de alias. Gebruik bij voorkeur een DNS A-record voor Kerberos-webapplicaties of controleer het gevraagde ticket met `klist` op de client.

## Stappenplan SPN- en Delegation-configuratie

### 1. Bestaande en dubbele SPN's controleren

Controleer altijd eerst of een SPN al bestaat in het forest. Een dubbele SPN zorgt ervoor dat Kerberos direct faalt (Event ID `11` van bron `KDC`) en terugvalt op NTLM of inlogprompts geeft.

```powershell safe
# Zoek alle geregistreerde SPN's op een specifiek serviceaccount (bijv. een gMSA)
setspn -L CONTOSO\svc-intranet$

# Controleer of een specifieke SPN al ergens in het domein of forest geregistreerd is
setspn -Q HTTP/intranet.contoso.local

# Zoek forest-breed naar dubbele SPN's (-X = forest-wide, -F = forest level)
setspn -X -F
```

### 2. Nieuwe SPN veilig registreren (`setspn -S`)

Gebruik altijd de vlag `-S` (en niet `-A`), omdat `-S` vooraf controleert op duplicaten voordat de SPN wordt weggeschreven. Registreer zowel de FQDN als de korte NetBIOS-naam:

```powershell change admin
setspn -S HTTP/intranet.contoso.local CONTOSO\svc-intranet$
setspn -S HTTP/intranet CONTOSO\svc-intranet$
```

### 3. Resource-Based Constrained Delegation (RBCD) instellen

Geef het front-end serviceaccount `svc-intranet$` toestemming om namens gebruikers door te verbinden naar back-end SQL-server `SQL-01`:

```powershell change admin
$frontend = Get-ADServiceAccount -Identity "svc-intranet"
$backend  = Get-ADComputer -Identity "SQL-01"

Set-ADComputer -Identity $backend -PrincipalsAllowedToDelegateToAccount $frontend
```

Controleer in productie ook of er nog onveilige accounts met *Unconstrained Delegation* buiten de Domain Controllers bestaan:

```powershell safe
Get-ADObject -Filter 'userAccountControl -band 0x80000 -and primaryGroupID -ne 516' -Properties samAccountName, servicePrincipalName |
    Select-Object Name, ObjectClass, samAccountName
```

## Voorbeeld

Voor het interne portaal `intranet.contoso.local` (op `SRV-WEB-01`, `10.20.10.25`) worden SPN's geregistreerd op gMSA `svc-intranet$` en gecontroleerd op duplicaten vanaf `DC-01.contoso.local`:

```text output
PS C:\> setspn -S HTTP/intranet.contoso.local CONTOSO\svc-intranet$
Checking domain DC=contoso,DC=local

Registering ServicePrincipalNames for CN=svc-intranet,CN=Managed Service Accounts,DC=contoso,DC=local
        HTTP/intranet.contoso.local
Updated object

PS C:\> setspn -X
Checking domain DC=contoso,DC=local
Processing entry 0
found 0 group of duplicate SPNs.
```

## Veelvoorkomende fouten

- **`setspn -A` gebruiken in plaats van `setspn -S`:** De vlag `-A` voegt een SPN blind toe zonder duplicaatcontrole, wat direct leidt tot dubbele SPN's wanneer een dienst naar een nieuw serviceaccount verhuist.
- **De SPN op zowel het computeraccount als een serviceaccount zetten:** Als IIS Application Pool draait onder `CONTOSO\svc-intranet$`, mag `HTTP/intranet.contoso.local` *alleen* op dat serviceaccount staan en niet op het computeraccount `SRV-WEB-01$`.
- **Accounts in de groep `Protected Users` of met *Account is sensitive and cannot be delegated* testen:** Voor deze accounts blokkeert Active Directory bewust elke vorm van Kerberos Delegation.
- **Kerberos-ticketcache niet legen na een SPN-wijziging:** Clients bewaren tickets en negatieve antwoorden tijdelijk in het geheugen; voer op de testclient `klist purge` uit voordat je opnieuw test.

## Controle achteraf

Verifieer op een ingelogd werkstation (zonder adminrechten) na het openen van de webapplicatie of er daadwerkelijk een geldig Kerberos-ticket is uitgereikt en controleer RBCD op het back-end object:

```powershell safe
# Op het clientwerkstation: toon actieve Kerberos-tickets
klist tickets | Select-String "intranet.contoso.local" -Context 1,3

# Op een beheersysteem: controleer RBCD-toewijzing op de back-end server
Get-ADComputer -Identity "SQL-01" -Properties PrincipalsAllowedToDelegateToAccount |
    Select-Object -ExpandProperty PrincipalsAllowedToDelegateToAccount
```
---
id: windows-server-ad-audit-wijzigingen-traceren
title: Active Directory wijzigingen auditen en traceren via Event Logs
category: windows-server
subcategory: active-directory
description: Schakel Advanced Audit Policy en SACL's in op Active Directory om achteraf exact te achterhalen wie welk gebruikersaccount, groepslidmaatschap of OU-object heeft gewijzigd.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, Auditpol, Event Viewer, PowerShell, GPO]
tags: [ad auditing, wijzigingen traceren, event id 4728, event id 4720, event id 5136, directory service changes, sacl, auditpol, security log, wie heeft groep aangepast, forensisch onderzoek, compliance]
wp: [B1-K3-W1, P2-K1-W3, P2-K2-W1]
related: [ad-delegation-of-control-ou-rechten, gpo-beheer-powershell, ad-gebruikers-groepen-powershell, ad-replicatie-repadmin-dcdiag]
status: official
errorcodes: []
source: Microsoft Learn - Audit Directory Service Changes | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/audit-directory-service-changes | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Active Directory Auditing om te kunnen aantonen en onderzoeken *wie*, *wanneer* en *vanaf welk systeem* gevoelige wijzigingen heeft uitgevoerd — zoals het toevoegen van een account aan `Domain Admins`, het verwijderen van een gebruiker of het aanpassen van een attribuut op een OU of GPO. Zonder vooraf geconfigureerde auditregels worden attribuutwijzigingen (zoals Event ID `5136`) standaard niet gelogd.

## Belangrijkste AD Security Event ID's

Om attribuutwijzigingen op AD-objecten te loggen (`Directory Service Changes`) zijn **twee onderdelen** tegelijk vereist: (1) de Advanced Audit Policy op de Domain Controllers via de `Default Domain Controllers Policy` GPO, en (2) een **System Access Control List (SACL)** op de betreffende OU of domeinroot.

| Event ID | Subcategorie | Betekenis |
| :--- | :--- | :--- |
| `4720` / `4726` | User Account Management | Gebruikersaccount aangemaakt (`4720`) of verwijderd (`4726`) |
| `4723` / `4724` | User Account Management | Wachtwoord door gebruiker zelf gewijzigd (`4723`) of gereset door beheerder (`4724`) |
| `4728` / `4729` | Security Group Management | Lid toegevoegd aan (`4728`) of verwijderd uit (`4729`) een Global security group |
| `4732` / `4733` | Security Group Management | Lid toegevoegd aan (`4732`) of verwijderd uit (`4733`) een Domain Local group (bijv. `Administrators`) |
| `4756` / `4757` | Security Group Management | Lid toegevoegd aan (`4756`) of verwijderd uit (`4757`) een Universal group (bijv. `Enterprise Admins`) |
| `5136` / `5137` / `5141` | Directory Service Changes | AD-object gewijzigd (`5136`, toont oude en nieuwe waarde), aangemaakt (`5137`) of verwijderd (`5141`) |

> [!VERIFIEER] Active Directory Security Events worden alleen geschreven op de **Domain Controller waarop de wijziging daadwerkelijk is doorgevoerd** (het lokale Security-log repliceert niet mee met AD!). Stuur Security-logs in productie door naar een centrale SIEM of Windows Event Forwarding (WEF) collector, anders overschrijft het lokale logbestand oude events.

## Stappenplan Auditconfiguratie en Loganalyse

### 1. Huidige Advanced Audit Policy op een DC controleren

Controleer op een Domain Controller of de benodigde subcategorieën op `Success` (en waar gewenst `Failure`) staan. Pas wijzigingen in productie altijd toe via een GPO op `OU=Domain Controllers` (`Computer Configuration > Policies > Windows Settings > Security Settings > Advanced Audit Policy Configuration`), anders overschrijft groepsbeleid handmatige `auditpol`-instellingen.

```powershell safe
auditpol /get /category:"Account Management","DS Access"
```

Om een ontbrekende subcategorie in een testlab direct te activeren en de maximale grootte van het Security-log te verruimen naar 1 GB:

```powershell change admin
auditpol /set /subcategory:"Directory Service Changes" /success:enable
auditpol /set /subcategory:"Security Group Management" /success:enable /failure:enable
auditpol /set /subcategory:"User Account Management" /success:enable /failure:enable
wevtutil sl Security /ms:1073741824
```

### 2. SACL instellen op een OU voor Event ID 5136

Voeg een audit-regel (SACL) toe op een kritieke OU zodat schrijf- en verwijderacties door `Authenticated Users` worden vastgelegd:

```powershell change admin
Import-Module ActiveDirectory
$ouPath = "AD:\OU=Beheer,DC=contoso,DC=local"
$acl = Get-Acl -Path $ouPath -Audit

$principal = New-Object System.Security.Principal.SecurityIdentifier("S-1-5-11") # Authenticated Users
$rights = [System.DirectoryServices.ActiveDirectoryRights]"WriteProperty,Delete,DeleteTree,WriteDacl"
$auditRule = New-Object System.DirectoryServices.ActiveDirectoryAuditRule(
    $principal, $rights, "Success", [System.DirectoryServices.ActiveDirectorySecurityInheritance]::All
)

$acl.AddAuditRule($auditRule)
Set-Acl -Path $ouPath -AclObject $acl
```

### 3. Groepswijzigingen doorzoeken op alle Domain Controllers

Zoek over alle Domain Controllers heen wie in de afgelopen 24 uur wijzigingen in beveiligingsgroepen heeft doorgevoerd:

```powershell safe
$start = (Get-Date).AddHours(-24)
$dcs = (Get-ADDomainController -Filter *).HostName

Invoke-Command -ComputerName $dcs -ScriptBlock {
    Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4728,4729,4732,4733,4756,4757; StartTime=$using:start } -ErrorAction SilentlyContinue |
        ForEach-Object {
            $xml = [xml]$_.ToXml()
            $data = @{}
            $xml.Event.EventData.Data | ForEach-Object { $data[$_.Name] = $_.'#text' }
            [PSCustomObject]@{
                TimeCreated = $_.TimeCreated
                DC          = $env:COMPUTERNAME
                EventId     = $_.Id
                Actor       = "$($data.SubjectDomainName)\$($data.SubjectUserName)"
                TargetGroup = $data.TargetUserName
                MemberDN    = $data.MemberName
            }
        }
} | Format-Table -AutoSize
```

## Voorbeeld

Bij een beveiligingscontrole in `contoso.local` wordt gezocht wie het account `j.bakker` aan `Domain Admins` heeft toegevoegd. Het script doorzoekt `DC-01` en `DC-02` en vindt de actie op `DC-01`:

```text output
TimeCreated          DC    EventId Actor                 TargetGroup   MemberDN
-----------          --    ------- -----                 -----------   --------
01-12-2026 14:22:09  DC-01    4728 CONTOSO\adm-hendriks  Domain Admins CN=Jan Bakker,OU=Beheer,DC=contoso,DC=local
```

## Veelvoorkomende fouten

- **Alleen op één Domain Controller zoeken:** Beheertools maken willekeurig of via AD Sites verbinding met een beschikbare DC; controleer zonder SIEM altijd alle DC's (of gebruik `repadmin /showobjmeta` om aan de hand van *Originating DSA* eerst te zien op welke DC een attribuut voor het laatst is aangepast).
- **Klassieke Audit Policy en Advanced Audit Policy door elkaar gebruiken:** Activeer in GPO altijd `Audit: Force audit policy subcategory settings to override audit policy category settings`, anders negeert Windows Server de fijnmazige subcategorieën.
- **Standaard Security-loggrootte van 20 tot 128 MB laten staan op een DC:** Op een drukke Domain Controller rolt een klein Security-log binnen enkele uren of minuten alweer over, waardoor oudere events verdwijnen.
- **`Everyone` voor `ReadProperty` in een SACL opnemen op domeinroot:** Dit genereert duizenden events per seconde bij reguliere LDAP-queries en veroorzaakt hoge CPU- en schijfbelasting op de Domain Controller.

## Controle achteraf

Controleer met `repadmin /showobjmeta` op een specifiek object vanuit welke DC en op welk tijdstip de laatste attribuutwijziging kwam, en verifieer dat de SACL actief op de OU staat:

```powershell safe
repadmin /showobjmeta DC-01 "CN=Domain Admins,CN=Users,DC=contoso,DC=local"
(Get-Acl -Path "AD:\OU=Beheer,DC=contoso,DC=local" -Audit).Audit | Format-Table IdentityReference, ActiveDirectoryRights, AuditFlags
```
