---
id: ad-ou-acl-delegaties-controleren
title: Gedelegeerde rechten op OU's in Active Directory periodiek controleren
category: security
subcategory: active directory
description: Vind en rapporteer vergeten of te ruime delegaties op OU's met PowerShell en dsacls.
kind: procedure
platform: Windows Server (Active Directory Domain Services)
difficulty: gevorderd
tech: [Active Directory, PowerShell, dsacls]
tags: [ou-delegatie, acl, dsacls, get-acl, least privilege]
wp: [P2-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn - Windows Server | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Delegaties op OU's blijven vaak staan nadat een project is afgerond of een beheerpartij is vertrokken. Met een periodieke export van de expliciete rechten zie je wie accounts mag aanmaken, wachtwoorden mag resetten of de ACL zelf mag aanpassen.

## Expliciete rechten exporteren

Dit script leest de domeinroot en alle OU's. Het toont alleen niet-overgeërfde regels voor domeinaccounts, domeingroepen en onbekende SID's.

```powershell
Import-Module ActiveDirectory
$netbios = (Get-ADDomain).NetBIOSName
$doelen = @((Get-ADDomain).DistinguishedName) +
          (Get-ADOrganizationalUnit -Filter *).DistinguishedName
$negeer = '\\(Domain Admins|Enterprise Admins|Key Admins|Enterprise Key Admins)$'

$rapport = foreach ($dn in $doelen) {
    (Get-Acl -Path "AD:\$dn").Access | Where-Object {
        -not $_.IsInherited -and
        $_.IdentityReference.Value -notmatch $negeer -and
        ($_.IdentityReference.Value -like "$netbios\*" -or
         $_.IdentityReference.Value -like 'S-1-5-21-*')
    } | Select-Object @{n='OU';e={$dn}}, IdentityReference, AccessControlType,
        ActiveDirectoryRights, ObjectType, InheritedObjectType, InheritanceType
}
$rapport | Export-Csv .\ou-delegaties.csv -NoTypeInformation
```

Rechten die aan ingebouwde `BUILTIN`-groepen zijn gegeven vallen buiten dit filter; controleer die apart.

## Beoordelen

| Bevinding | Waarom een risico |
|---|---|
| `GenericAll` | Volledige controle over de objecten |
| `WriteDacl` of `WriteOwner` | Houder kan zichzelf meer rechten geven |
| `ExtendedRight` met GUID `00299570-246d-11d0-a768-00aa006e0529` | Wachtwoord resetten |
| `ExtendedRight` met lege GUID (allemaal nullen) | Alle uitgebreide rechten |
| Losse gebruiker in plaats van groep | Blijft staan bij functiewissel |
| Alleen een SID, zonder naam | Verwijderd of niet op te lossen account |

Vergelijk de export met je delegatieregister en met de vorige export (`Compare-Object`). Kijk voor één OU in detail met:

```powershell
dsacls "OU=Medewerkers,DC=contoso,DC=local"
```

## Ongewenste delegatie intrekken

> [!WARNING] `/R` verwijdert alle expliciete regels van deze groep of gebruiker op dit object, ook regels die nog nodig zijn. Bewaar eerst de uitvoer.

```powershell
dsacls "OU=Medewerkers,DC=contoso,DC=local" > .\acl-medewerkers-voor.txt
dsacls "OU=Medewerkers,DC=contoso,DC=local" /R "CONTOSO\DL-Oud-Project"
```

Overgeërfde rechten verwijder je op het niveau waar ze zijn ingesteld.

## Controle achteraf

- Draai de export opnieuw en controleer dat de ingetrokken regel ontbreekt.
- Laat de eigenaar van de OU testen of de legitieme beheertaken nog werken.
- Leg per overgebleven delegatie eigenaar, reden en herbeoordelingsdatum vast.

---
id: ad-legacy-groepen-pre-windows-2000-account-operators
title: Legacy-groepen in AD opschonen: Pre-Windows 2000 Compatible Access en Account Operators
category: security
subcategory: active directory
description: Herken ingebouwde AD-groepen die onnodig veel rechten geven en maak ze gecontroleerd leeg.
kind: procedure
platform: Windows Server (Active Directory Domain Services)
difficulty: gevorderd
tech: [Active Directory, PowerShell]
tags: [account operators, pre-windows 2000, anonymous logon, adminsdholder, hardening]
wp: [P2-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn - Windows Server | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sommige ingebouwde groepen bestaan vooral voor oude software. Ze geven brede lees- of beheerrechten en worden zelden gecontroleerd.

| Groep | SID | Risico | Gewenste inhoud |
|---|---|---|---|
| Pre-Windows 2000 Compatible Access | `S-1-5-32-554` | Leesrechten op gebruikers en groepen | Geen `Everyone` of `Anonymous Logon` |
| Account Operators | `S-1-5-32-548` | Accounts en groepen beheren, lokaal aanmelden op DC's | Leeg |
| Server Operators | `S-1-5-32-549` | Services en bestanden beheren op DC's | Leeg |
| Print Operators | `S-1-5-32-550` | Drivers laden op DC's | Leeg |

## Huidige leden inventariseren

Vraag het attribuut `member` op; zo zie je ook de bekende SID's onder `ForeignSecurityPrincipals`.

```powershell
foreach ($sid in 'S-1-5-32-554','S-1-5-32-548','S-1-5-32-549','S-1-5-32-550') {
    $g = Get-ADGroup -Identity $sid -Properties member
    [pscustomobject]@{ Groep = $g.Name; Leden = $g.member -join '; ' }
}
```

`CN=S-1-1-0` is Everyone, `CN=S-1-5-7` is Anonymous Logon en `CN=S-1-5-11` is Authenticated Users.

## Stappenplan

1. Zoek uit welke applicaties of beheerders van het lidmaatschap afhankelijk zijn.
2. Geef beheerders die Account Operators gebruiken een eigen groep met gerichte OU-delegatie.
3. Verwijder eerst `Everyone` en `Anonymous Logon`.

```powershell
$dn = (Get-ADDomain).DistinguishedName
Set-ADGroup -Identity 'S-1-5-32-554' -Remove @{
    member = "CN=S-1-5-7,CN=ForeignSecurityPrincipals,$dn"
}
```

Terugdraaien doe je met dezelfde opdracht en `-Add` in plaats van `-Remove`.

4. Haal `Authenticated Users` pas weg na een test. Sommige applicaties lezen groepslidmaatschappen van gebruikers; geef hun serviceaccount dan lidmaatschap van `Windows Authorization Access Group`.
5. Maak Account Operators leeg met `Remove-ADGroupMember`.
6. Oud-leden van beschermde groepen houden `adminCount=1` en uitgeschakelde overerving. Zoek ze op en herstel de overerving op accounts die niet meer beschermd hoeven te zijn.

```powershell
Get-ADUser -LDAPFilter '(adminCount=1)' -Properties adminCount |
    Select-Object SamAccountName, DistinguishedName
```

## Controle achteraf

- Draai de inventarisatie opnieuw en vergelijk met de gewenste inhoud.
- Herstart de betrokken servers of services, zodat ze een nieuw token krijgen.
- Bewaak de events `4732` en `4733` op de domeincontrollers: lid toegevoegd aan of verwijderd uit een lokale beveiligingsgroep.
- Controleer na een week de applicatielogs op nieuwe `Access denied`-meldingen.

---
id: kerberos-events-4768-4769-4771-lezen
title: Kerberos-aanmeldingen volgen met events 4768, 4769 en 4771
category: security
subcategory: logging en detectie
description: Lees de velden en foutcodes van Kerberos-ticketevents om mislukte en afwijkende aanmeldingen te herkennen.
kind: reference
platform: Windows Server domeincontrollers
difficulty: gemiddeld
tech: [Active Directory, Kerberos, PowerShell]
tags: [4768, 4769, 4771, kerberos, foutcodes]
wp: [P2-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn - Windows security auditing | https://learn.microsoft.com/en-us/windows/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Domeincontrollers registreren elke Kerberos-ticketaanvraag. Met drie events zie je wie zich aanmeldt, vanaf welk adres, welke dienst wordt gevraagd en waarom iets mislukt.

| Event | Betekenis | Belangrijke velden |
|---|---|---|
| `4768` | TGT aangevraagd | Account, Client Address, Result Code, Pre-Authentication Type |
| `4769` | Serviceticket aangevraagd | Account, Service Name, Ticket Encryption Type, Failure Code |
| `4771` | Pre-authenticatie mislukt | Account, Client Address, Failure Code |

## Foutcodes

| Code | Oorzaak |
|---|---|
| `0x6` | Gebruikersnaam onbekend |
| `0x7` | Dienst (SPN) onbekend |
| `0x12` | Account uitgeschakeld, verlopen of vergrendeld |
| `0x17` | Wachtwoord verlopen |
| `0x18` | Pre-authenticatie ongeldig, meestal een fout wachtwoord |
| `0x20` | Ticket verlopen, vaak onschuldig |
| `0x25` | Tijdsverschil te groot |

## Auditbeleid controleren

De events verschijnen alleen als auditing aanstaat (Engelstalige namen):

```powershell
auditpol /get /subcategory:"Kerberos Authentication Service"
auditpol /get /subcategory:"Kerberos Service Ticket Operations"
```

## Mislukte pre-authenticaties samenvatten

Elk event staat alleen op de DC die de aanvraag afhandelde. Vraag dus alle DC's op.

```powershell
$start = (Get-Date).AddHours(-24)
$events = foreach ($dc in (Get-ADDomainController -Filter *).HostName) {
    Get-WinEvent -ComputerName $dc -ErrorAction SilentlyContinue -FilterHashtable @{
        LogName = 'Security'; Id = 4771; StartTime = $start
    }
}
$events | ForEach-Object {
    $d = @{}
    ([xml]$_.ToXml()).Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
    [pscustomobject]@{ User = $d.TargetUserName; IP = $d.IpAddress; Code = $d.Status }
} | Group-Object IP, Code | Sort-Object Count -Descending |
    Select-Object Count, Name -First 15
```

## Afwijkingen herkennen

- Eén IP-adres met `0x18` op veel verschillende accounts wijst op password spraying.
- Veel `0x6` vanaf één bron duidt op het raden van gebruikersnamen.
- Veel `4769`-aanvragen met encryptietype `0x17` (RC4) voor verschillende serviceaccounts kan Kerberoasting zijn.
- Een `4768` met Pre-Authentication Type `0` betekent dat het account geen pre-authenticatie vereist.

## Controle achteraf

- Meld je op een testclient bewust een keer fout aan en zoek het `4771`-event met `0x18` terug.
- Controleer dat alle DC's hun Security-log naar de centrale logserver sturen.
- Leg normale bronnen van ruis vast (verouderde taak, oud opgeslagen wachtwoord) voordat je alarmdrempels instelt.

---
id: rdp-sessies-reconstrueren-1149-4778-4779
title: RDP-sessies reconstrueren met events 1149, 21, 4778 en 4779
category: security
subcategory: logging en detectie
description: Bouw uit de TerminalServices- en Security-logs een tijdlijn van wie wanneer via RDP verbond, loskoppelde en terugkwam.
kind: procedure
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Remote Desktop, PowerShell, Event Logs]
tags: [rdp, 1149, 4778, 4779, tijdlijn]
wp: [P2-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn - Windows Server | https://learn.microsoft.com/en-us/windows-server/remote/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een onderzoek wil je weten welk account vanaf welk adres een server gebruikte. Geen enkel log vertelt het hele verhaal, dus combineer je drie bronnen van de doelserver.

| Log | Event | Betekenis |
|---|---|---|
| TerminalServices-RemoteConnectionManager/Operational | `1149` | Netwerkauthenticatie gelukt, nog geen bewijs van een bureaublad |
| TerminalServices-LocalSessionManager/Operational | `21` | Sessie aangemeld |
| idem | `23` | Afgemeld |
| idem | `24` | Verbinding verbroken |
| idem | `25` | Opnieuw verbonden |
| Security | `4778` | Opnieuw verbonden met sessie, met clientnaam en -adres |
| Security | `4779` | Sessie losgekoppeld |

`4778` en `4779` vereisen de auditsubcategorie `Other Logon/Logoff Events`. Ze treden ook op bij snel wisselen van gebruiker aan de console.

## Stap 1: logs veiligstellen

Exporteer eerst, zodat oudere events niet worden overschreven terwijl je zoekt.

```powershell
New-Item -ItemType Directory -Force C:\Onderzoek | Out-Null
wevtutil epl Security C:\Onderzoek\security.evtx
wevtutil epl "Microsoft-Windows-TerminalServices-LocalSessionManager/Operational" C:\Onderzoek\lsm.evtx
wevtutil epl "Microsoft-Windows-TerminalServices-RemoteConnectionManager/Operational" C:\Onderzoek\rcm.evtx
```

## Stap 2: tijdlijn opbouwen

```powershell
$bronnen = @(
    @{ Path = 'C:\Onderzoek\rcm.evtx'; Id = 1149 }
    @{ Path = 'C:\Onderzoek\lsm.evtx'; Id = 21,23,24,25 }
    @{ Path = 'C:\Onderzoek\security.evtx'; Id = 4778,4779 }
)
$bronnen | ForEach-Object { Get-WinEvent -FilterHashtable $_ -ErrorAction SilentlyContinue } |
    Sort-Object TimeCreated |
    Select-Object TimeCreated, Id, Message |
    Export-Csv C:\Onderzoek\rdp-tijdlijn.csv -NoTypeInformation
```

## Stap 3: interpreteren

1. Een `1149` gevolgd door `21` is een nieuwe sessie.
2. `24` of `4779` zonder `23` betekent dat de sessie op de server doorliep.
3. `25` of `4778` is terugkeer naar een bestaande sessie. Vergelijk het bronadres met dat van de eerste verbinding.
4. Gebruik het sessie-ID om events te koppelen; ID's worden na verloop van tijd hergebruikt.
5. In het Security-log hoort bij RDP ook `4624` met logontype `10`; met NLA zie je vaak eerst type `3`.

Een bronadres kan een RD Gateway of jumpserver zijn. Zoek dan in de logs van die machine verder.

## Controle achteraf

- Maak zelf een testsessie, verbreek die, verbind opnieuw en meld af. Alle stappen moeten in de tijdlijn staan.
- Controleer de tijdsynchronisatie met `w32tm /query /status` voordat je servers vergelijkt.
- Noteer van welk tijdstip het oudste event per log is, zodat duidelijk is welke periode je niet kunt beoordelen.

---
id: windows-user-rights-assignment-beoordelen
title: Gebruikersrechten (User Rights Assignment) in Windows beoordelen
category: security
subcategory: systeembeveiliging
description: Herken gevoelige gebruikersrechten zoals Debug programs en Log on as a service en beperk ze via beleid.
kind: procedure
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Windows, Group Policy, PowerShell]
tags: [user rights assignment, sedebugprivilege, secedit, gpo, privileges]
wp: [P2-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn - Windows security | https://learn.microsoft.com/en-us/windows/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikersrechten bepalen wat een account op een computer mag, los van bestandsrechten. Een ten onrechte toegekend recht kan genoeg zijn om volledig beheerder te worden.

| Recht | Constante | Verwachting |
|---|---|---|
| Debug programs | `SeDebugPrivilege` | Alleen Administrators, liefst nog minder |
| Act as part of the operating system | `SeTcbPrivilege` | Niemand |
| Impersonate a client after authentication | `SeImpersonatePrivilege` | Administrators en serviceaccounts |
| Back up / Restore files and directories | `SeBackupPrivilege`, `SeRestorePrivilege` | Alleen back-upbeheer |
| Load and unload device drivers | `SeLoadDriverPrivilege` | Alleen Administrators |
| Log on as a service | `SeServiceLogonRight` | Alleen bekende serviceaccounts |
| Log on as a batch job | `SeBatchLogonRight` | Alleen accounts met geplande taken |

## Huidige toekenning exporteren

Voer uit in een verhoogde PowerShell:

```powershell
New-Item -ItemType Directory -Force C:\Temp | Out-Null
secedit /export /areas USER_RIGHTS /cfg C:\Temp\rechten.inf
Get-Content C:\Temp\rechten.inf | Where-Object { $_ -like 'Se*' } | ForEach-Object {
    $recht, $leden = $_ -split '\s*=\s*', 2
    $namen = foreach ($lid in $leden -split ',') {
        if ($lid.StartsWith('*')) {
            $sid = [System.Security.Principal.SecurityIdentifier]$lid.TrimStart('*')
            try { $sid.Translate([System.Security.Principal.NTAccount]).Value }
            catch { $sid.Value }
        } else { $lid }
    }
    [pscustomobject]@{ Recht = $recht; Leden = $namen -join '; ' }
} | Format-Table -Wrap
```

Gebruik `whoami /priv` om de privileges in je eigen token te zien.

## Beperken via beleid

1. Open de GPO en ga naar `Computer Configuration > Policies > Windows Settings > Security Settings > Local Policies > User Rights Assignment`.
2. Stel alleen de rechten in die je wilt beheren.
3. Neem alle benodigde accounts op. De GPO-waarde **vervangt** de lokale lijst en vult die niet aan.
4. Test eerst op een pilot-OU. Een vergeten account bij `Log on as a service` laat services niet meer starten, bijvoorbeeld van SQL Server of back-upsoftware.

Rechten die weigeren, zoals `Deny log on through Remote Desktop Services`, gaan voor op de bijbehorende toestemming.

## Controle achteraf

- Voer `gpupdate /force` uit en maak daarna opnieuw een export.
- Controleer met `gpresult /h C:\Temp\gpo.html` welke GPO de waarde levert.
- Herstart een testserver en controleer dat alle automatische services draaien.
- Bewaak de events `4704` (recht toegekend) en `4705` (recht ingetrokken); hiervoor moet `Authorization Policy Change` geaudit worden.

---
id: mailbox-delegaties-sendas-rechten-auditen
title: Mailboxdelegaties en Send As-rechten in Exchange auditen
category: security
subcategory: microsoft 365
description: Inventariseer FullAccess-, Send As- en Send on Behalf-rechten en spoor ongewenste toegang tot mailboxen op.
kind: script
platform: Exchange Online
difficulty: gemiddeld
tech: [Exchange Online, PowerShell, Microsoft 365]
tags: [fullaccess, send as, send on behalf, mailboxrechten, audit]
wp: [P2-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn - Exchange PowerShell | https://learn.microsoft.com/en-us/powershell/exchange/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Delegaties stapelen zich op bij vervanging, vakantie en functiewissels. Een overzicht van alle rechten laat zien wie andermans mail kan lezen of namens een ander kan versturen.

| Recht | Wat kan de gedelegeerde | Opvragen met |
|---|---|---|
| FullAccess | Mailbox openen en inhoud beheren | `Get-EXOMailboxPermission` |
| Send As | Verzenden alsof het de eigenaar is | `Get-EXORecipientPermission` |
| Send on Behalf | Verzenden namens, zichtbaar voor de ontvanger | `GrantSendOnBehalfTo` |

## Inventarisatiescript

```powershell
Connect-ExchangeOnline
$boxen = Get-EXOMailbox -ResultSize Unlimited -Properties GrantSendOnBehalfTo

$rapport = foreach ($mb in $boxen) {
    $id = $mb.UserPrincipalName
    Get-EXOMailboxPermission -Identity $id |
        Where-Object { $_.User -ne 'NT AUTHORITY\SELF' -and -not $_.IsInherited } |
        ForEach-Object { [pscustomobject]@{ Mailbox=$id; Wie=$_.User; Recht=$_.AccessRights -join ',' } }
    Get-EXORecipientPermission -Identity $id |
        Where-Object { $_.Trustee -ne 'NT AUTHORITY\SELF' } |
        ForEach-Object { [pscustomobject]@{ Mailbox=$id; Wie=$_.Trustee; Recht='SendAs' } }
    $mb.GrantSendOnBehalfTo | ForEach-Object {
        [pscustomobject]@{ Mailbox=$id; Wie=$_; Recht='SendOnBehalf' }
    }
}
$rapport | Export-Csv .\mailboxrechten.csv -NoTypeInformation
```

Maprechten, bijvoorbeeld op een agenda of Postvak IN, staan hier niet in. Controleer die voor gevoelige mailboxen met `Get-EXOMailboxFolderPermission`; mapnamen hangen af van de taal van de mailbox.

## Beoordelen

- Rechten op mailboxen van directie, HR en financiën hebben een aantoonbare aanvraag nodig.
- Controleer gedelegeerden die uit dienst zijn of een andere functie hebben.
- Staat een groep als gedelegeerde, beoordeel dan ook de groepsleden.
- Onderzoek recent toegevoegde rechten in het auditlog:

```powershell
Search-UnifiedAuditLog -StartDate (Get-Date).AddDays(-30) -EndDate (Get-Date) `
  -Operations Add-MailboxPermission,Add-RecipientPermission,Set-Mailbox
```

`Set-Mailbox` levert ook andere wijzigingen op; filter in `AuditData` op `GrantSendOnBehalfTo`.

## Intrekken

```powershell
Remove-MailboxPermission -Identity directie@contoso.nl -User j.devries@contoso.nl -AccessRights FullAccess
Remove-RecipientPermission -Identity directie@contoso.nl -Trustee j.devries@contoso.nl -AccessRights SendAs
Set-Mailbox -Identity directie@contoso.nl -GrantSendOnBehalfTo @{Remove='j.devries@contoso.nl'}
```

## Controle achteraf

- Draai het script opnieuw en vergelijk met de vorige export.
- Laat mailboxeigenaren de overgebleven delegaties bevestigen.
- Houd er rekening mee dat Outlook een ingetrokken recht nog enige tijd kan tonen.

---
id: defender-detectie-events-1116-1117-lezen
title: Microsoft Defender-detecties lezen in events 1116 en 1117
category: security
subcategory: logging en detectie
description: Filter de detectie- en actie-events van Defender Antivirus uit en verzamel ze centraal.
kind: reference
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Microsoft Defender Antivirus, PowerShell, Windows Event Forwarding]
tags: [defender, 1116, 1117, malwaredetectie, event forwarding]
wp: [P2-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn - Defender Antivirus | https://learn.microsoft.com/en-us/defender-endpoint/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Defender Antivirus schrijft detecties naar het log `Microsoft-Windows-Windows Defender/Operational`, in Event Viewer te vinden onder `Applications and Services Logs > Microsoft > Windows > Windows Defender`. Zonder centrale verzameling blijft een melding vaak alleen op het apparaat staan.

| Event | Betekenis |
|---|---|
| `1116` | Malware of ongewenste software gedetecteerd |
| `1117` | Actie uitgevoerd tegen de dreiging |
| `1118` | Actie mislukt |
| `1119` | Actie kritiek mislukt |
| `5001` | Realtimebeveiliging uitgeschakeld |
| `5007` | Configuratie gewijzigd |

## Velden uitlezen

De namen in de event-XML bevatten spaties, dus zet er aanhalingstekens om.

```powershell
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-Windows Defender/Operational'
    Id      = 1116, 1117, 1118, 1119
} -ErrorAction SilentlyContinue | ForEach-Object {
    $d = @{}
    ([xml]$_.ToXml()).Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
    [pscustomobject]@{
        Tijd      = $_.TimeCreated
        Id        = $_.Id
        Detectie  = $d['Detection ID']
        Dreiging  = $d['Threat Name']
        Ernst     = $d['Severity Name']
        Gebruiker = $d['Detection User']
        Proces    = $d['Process Name']
        Pad       = $d['Path']
        Actie     = $d['Action Name']
    }
} | Format-List
```

## Beoordelen

1. Koppel `1116` en `1117` aan de hand van de Detection ID.
2. Een `1116` zonder geslaagde actie, of een `1118`/`1119`, vraagt direct opvolging.
3. Kijk naar het pad: een bestand in `Downloads` vertelt iets anders dan een proces in `AppData` dat zichzelf opnieuw aanmaakt.
4. Herhaalde detecties van dezelfde dreiging wijzen op een achtergebleven bron, zoals een geplande taak.

## Centraal verzamelen

1. Voer op de collector `wecutil qc` uit.
2. Wijs clients via GPO de collector aan (`Configure target Subscription Manager`).
3. Maak een subscription met deze query:

```text
<QueryList>
  <Query Id="0">
    <Select Path="Microsoft-Windows-Windows Defender/Operational">
      *[System[(EventID=1116 or EventID=1117 or EventID=1118 or EventID=1119 or EventID=5001 or EventID=5007)]]
    </Select>
  </Query>
</QueryList>
```

Controleer dat het account van de forwarder (Network Service) dit log mag lezen. Beheer je Defender met Defender for Endpoint, dan zie je de waarschuwingen ook in het portaal.

## Controle achteraf

- Test op een pilotapparaat met het onschadelijke EICAR-testbestand en zoek `1116` en `1117` terug.
- Controleer dat dezelfde events op de collector in `Forwarded Events` aankomen.
- Stel een melding in op `1118`, `1119` en `5001`.

---
id: defender-for-endpoint-live-response
title: Live Response in Microsoft Defender for Endpoint gebruiken bij onderzoek
category: security
subcategory: incidentrespons
description: Haal op afstand bestanden op, bekijk processen en draai scripts op een endpoint, met de juiste rechten en logging.
kind: procedure
platform: Microsoft Defender for Endpoint (Microsoft Defender-portaal)
difficulty: gevorderd
tech: [Microsoft Defender for Endpoint, Live Response, PowerShell]
tags: [live response, edr, forensisch onderzoek, getfile, incidentrespons]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn - Defender for Endpoint | https://learn.microsoft.com/en-us/defender-endpoint/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Live Response open je vanuit het portaal een opdrachtsessie op een onboarded apparaat. Je verzamelt bewijs en grijpt in zonder ter plaatse te zijn of RDP-toegang met beheerderswachtwoord te gebruiken.

## Voorwaarden

- Zet Live Response aan bij de geavanceerde functies van de endpointinstellingen. Voor servers is er een aparte schakelaar.
- Ken rechten toe via rollen: basis (vooral lezen) of geavanceerd (onder meer bestanden ophalen, uploaden en scripts draaien).
- De analist heeft toegang nodig tot de apparaatgroep van het endpoint.
- Niet-ondertekende scripts draaien alleen als dat apart is toegestaan. Laat dit bij voorkeur uit.

## Sessie uitvoeren

1. Open de apparaatpagina en kies voor het starten van een Live Response-sessie.
2. Leg het incidentnummer vast en kijk eerst rond zonder iets te wijzigen.

| Opdracht | Doel |
|---|---|
| `processes` | Draaiende processen |
| `connections` | Actieve netwerkverbindingen |
| `persistence` | Bekende persistentiemethoden |
| `services`, `scheduledtasks`, `startupfolders` | Autostarts nalopen |
| `findfile` | Bestand op naam zoeken |
| `fileinfo` | Informatie over een bestand |
| `help` | Beschikbare opdrachten en syntaxis |

3. Haal verdachte bestanden op als bewijs (geavanceerd recht):

```text
getfile "C:\Users\Public\update.exe"
```

4. Scripts staan eerst in de bibliotheek. Upload ze daar, controleer de inhoud en draai ze:

```text
library
run Get-Inventaris.ps1
```

5. Gebruik `analyze` voor een beoordeling van een bestand en pas `remediate` toe nadat het bewijs is veiliggesteld.

Isoleer bij actieve aanval het apparaat via de apparaatpagina; de verbinding met Defender blijft dan behouden.

## Logging en zorgvuldigheid

- De sessie houdt een opdrachtlog bij en acties komen in het Action center terecht.
- Opgehaalde bestanden kunnen persoonsgegevens bevatten. Bewaar ze afgeschermd en alleen zo lang als nodig.
- Noteer per bestand de hash, het tijdstip en wie het ophaalde.
- Een inactieve sessie verloopt; start grote verzamelacties dus bewust en volg ze op.

## Controle achteraf

- Controleer in het opdrachtlog dat alleen de bedoelde acties zijn uitgevoerd.
- Verwijder tijdelijke scripts en bestanden die je zelf op het endpoint hebt gezet.
- Hef isolatie pas op na bevestiging dat de dreiging weg is.
- Beoordeel periodiek wie het geavanceerde Live Response-recht heeft.

---
id: aws-rootaccount-beveiligen
title: Het AWS-rootaccount beveiligen: MFA, geen toegangssleutels en waarschuwingen
category: security
subcategory: cloudbeveiliging
description: Scherm het AWS-rootaccount af, gebruik het vrijwel nooit en laat elk gebruik een melding geven.
kind: procedure
platform: AWS
difficulty: beginner
tech: [AWS, IAM, CloudTrail, EventBridge]
tags: [aws root, mfa, access keys, cloudtrail, eventbridge]
wp: [P2-K2-W1, B1-K2-W1]
status: general
source: AWS IAM User Guide | https://docs.aws.amazon.com/IAM/latest/UserGuide/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het rootaccount is het e-mailadres waarmee het AWS-account is aangemaakt. Het heeft vrijwel onbeperkte rechten en je kunt die binnen het eigen account niet met IAM-beleid inperken. Gebruik het alleen voor taken die niet anders kunnen, zoals bepaalde account- en betalingswijzigingen.

## Stappen

1. Gebruik als e-mailadres een beheerde gedeelde mailbox met beperkte toegang, niet het adres van één persoon.
2. Stel een uniek, lang wachtwoord in en bewaar het in een kluis: `<wachtwoord>`.
3. Registreer MFA, bij voorkeur een FIDO2-beveiligingssleutel, en een tweede als reserve.
4. Verwijder alle toegangssleutels van root onder `Security credentials`.
5. Werk dagelijks via IAM Identity Center met tijdelijke aanmeldgegevens.
6. Leg vast wie in nood bij root kan en eis twee personen (wachtwoord en MFA gescheiden).

In AWS Organizations kun je rootreferenties van lidaccounts centraal beheren en verwijderen, en rootacties daar met een SCP beperken. Een SCP werkt niet op het managementaccount.

## Status controleren

```bash
aws iam get-account-summary \
  --query "SummaryMap.{MFA:AccountMFAEnabled,Sleutels:AccountAccessKeysPresent}"
```

Verwacht `MFA` gelijk aan `1` en `Sleutels` gelijk aan `0`.

## Waarschuwing bij gebruik

Zorg eerst voor een CloudTrail-trail. Maak een SNS-topic met abonnement en daarna in `us-east-1`, waar rootaanmeldingen in de console worden geregistreerd, een EventBridge-regel met dit patroon:

```text
{
  "detail-type": ["AWS Console Sign In via CloudTrail", "AWS API Call via CloudTrail"],
  "detail": { "userIdentity": { "type": ["Root"] } }
}
```

Kies het SNS-topic als doel. Maak je de regel met de CLI in plaats van de console, voeg dan zelf aan het topicbeleid toe dat `events.amazonaws.com` mag publiceren, anders komt er niets aan. Rootacties via de API in andere regio's vragen ook daar een regel.

## Controle achteraf

- Meld één keer gepland aan als root en controleer dat de melding binnenkomt.
- Zoek de aanmelding terug in CloudTrail Event history in `us-east-1`.
- Bevestig het e-mailabonnement van SNS; zonder bevestiging ontvang je niets.
- Controleer elk kwartaal de sleutelstatus, de MFA-apparaten en de contactgegevens.

---
id: azure-storage-sas-tokens-risico
title: SAS-tokens voor Azure Storage: risico's van te ruime en langlevende tokens
category: security
subcategory: cloudbeveiliging
description: Ken de soorten SAS-tokens, vermijd veelgemaakte fouten en kies veiligere alternatieven met Entra-autorisatie.
kind: concept
platform: Microsoft Azure Storage
difficulty: gemiddeld
tech: [Azure Storage, Azure CLI, Microsoft Entra ID]
tags: [sas token, azure storage, user delegation sas, account key, entra id]
wp: [P2-K2-W1, B1-K2-W1]
status: general
source: Microsoft Learn - Azure Storage | https://learn.microsoft.com/en-us/azure/storage/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Shared Access Signature (SAS) is een URL met ondertekende rechten. Wie de URL heeft, kan hem gebruiken. Een gelekt token in een repository, ticket of log geeft dus directe toegang tot de data.

## Soorten

| Soort | Ondertekend met | Intrekken |
|---|---|---|
| User delegation SAS | Sleutel op basis van Entra-aanmelding, maximaal 7 dagen | Delegatiesleutels intrekken |
| Service SAS | Accountsleutel | Stored access policy aanpassen, of sleutel roteren |
| Account SAS | Accountsleutel, kan meerdere services omvatten | Sleutel roteren |

Een los service- of account-SAS is niet afzonderlijk in te trekken.

## Veelgemaakte fouten

- Vervaldatum jaren in de toekomst.
- Schrijf-, verwijder- of lijstrechten terwijl alleen lezen nodig is.
- Account-SAS terwijl toegang tot één blob genoeg is.
- Token vast in broncode of configuratie.
- Geen beperking tot HTTPS en, waar mogelijk, bron-IP.

Herken dit in de URL: `sp` toont de rechten, `se` de vervaltijd, `spr` het protocol en `sip` het toegestane IP-bereik.

## Veiligere alternatieven

1. Laat applicaties met een managed identity en een datarol zoals `Storage Blob Data Reader` werken; dan is geen SAS nodig.
2. Moet een derde toch een link krijgen, gebruik dan een kortlevende user delegation SAS:

```bash
az storage blob generate-sas \
  --account-name stcontosodocs --container-name uitwisseling --name rapport.pdf \
  --permissions r --expiry 2026-12-11T12:00Z --https-only \
  --auth-mode login --as-user --full-uri
```

Kies een vervaltijd van enkele uren vanaf nu.

3. Gebruik je toch een service SAS, koppel hem dan aan een stored access policy.
4. Schakel autorisatie met de accountsleutel uit zodra niets er meer van afhangt. Dit breekt ook bestaande service- en account-SAS.

```bash
az storage account update -g rg-data -n stcontosodocs --allow-shared-key-access false
```

## Bij een gelekt token

Voor user delegation SAS:

```bash
az storage account revoke-delegation-keys -g rg-data -n stcontosodocs
```

Voor ad-hoc service- of account-SAS roteer je de gebruikte sleutel met `az storage account keys renew`. Werk eerst applicaties die deze sleutel gebruiken om naar de andere sleutel.

## Controle achteraf

- Zet diagnostische logging aan en kijk wie nog sleutels of SAS gebruikt:

```text
StorageBlobLogs
| where AuthenticationType in ("SAS", "AccountKey")
| summarize Aantal = count() by AuthenticationType, CallerIpAddress, OperationName
```

- Test dat een ingetrokken of verlopen URL een autorisatiefout geeft; intrekken kan even duren.
- Controleer repositories en tickets op URL's met `sig=`.
