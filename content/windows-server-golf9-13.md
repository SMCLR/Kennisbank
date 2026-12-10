---
id: wsrv-ad-krbtgt-wachtwoord-dubbel-resetten
title: KRBTGT-wachtwoord veilig dubbel resetten na een beveiligingsincident
category: windows-server
subcategory: Active Directory
description: Reset het krbtgt-account veilig twee keer met voldoende tussentijd om Golden Ticket-aanvallen te mitigeren zonder massale uitval.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Kerberos]
tags: [krbtgt, golden ticket, kerberos, incident response, wachtwoord resetten, active directory, ad-beveiliging, dc-replicatie]
wp: [P2-K1-W2, P2-K2-W2]
related: [kerberos-ntlm-authenticatie-klist, ad-replicatie-repadmin-dcdiag, ad-gezondheidscheck-procedure, wsrv-ad-rodc-password-replication-policy]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het ingebouwde `krbtgt`-account in elk Active Directory-domein wordt gebruikt om alle Kerberos Ticket Granting Tickets (TGT's) te versleutelen en te ondertekenen. Wanneer een aanvaller de NTLM-hash of AES-sleutel van dit account buitmaakt, kan deze zogeheten Golden Tickets genereren met volledige domeinrechten, zelfs nadat beheerderswachtwoorden zijn gewijzigd.

Active Directory bewaart altijd zowel het huidige wachtwoord als het direct voorgaande wachtwoord (`N-1`) van `krbtgt` zodat lopende TGT's tijdens een sleutelwissel geldig blijven. Daarom moet je het `krbtgt`-wachtwoord **twee keer** resetten om een gecompromitteerde sleutel volledig uit de geschiedenis te verwijderen. Tussen beide resets moet je minimaal de maximale TGT-levensduur (standaard 10 uur) én volledige AD-replicatie afwachten om te voorkomen dat alle gebruikers en servers tegelijk hun Kerberos-sessie verliezen.

| Fase | Actie | Minimale wachttijd | Doel |
| --- | --- | --- | --- |
| Voorbereiding | AD-replicatie en `msDS-KeyVersionNumber` controleren | N.v.t. | Gezonde uitgangssituatie borgen |
| Reset 1 | Wachtwoord van `krbtgt` voor de eerste keer resetten | 10 tot 24 uur na volledige replicatie | Oude sleutel verschuift naar `N-1`; nieuwe TGT's gebruiken sleutel `N` |
| Verificatie | Replicatie van `unicodePwd` op alle DC's controleren | Direct na Reset 1 | Bevestigen dat alle DC's het nieuwe `kvno` hebben ontvangen |
| Reset 2 | Wachtwoord van `krbtgt` voor de tweede keer resetten | Minimaal 10 uur (MaxTicketAge) na Reset 1 | Gecompromitteerde sleutel wordt definitief uit de historie gewist |

Let op: Read-Only Domain Controllers (RODC's) gebruiken elk een eigen account met de naam `krbtgt_<nummer>`. Als een RODC is gecompromitteerd, reset je ook het specifieke RODC-`krbtgt`-account.

## Stappenplan

Controleer eerst de huidige status van het `krbtgt`-account, het sleutelversienummer (`msDS-KeyVersionNumber`) en de algehele replicatiestatus van alle domeincontrollers.

```powershell safe
Import-Module ActiveDirectory

# Huidige status en sleutelversie van krbtgt opvragen
Get-ADUser -Identity "krbtgt" -Properties PasswordLastSet, msDS-KeyVersionNumber, WhenChanged |
    Select-Object SamAccountName, PasswordLastSet, msDS-KeyVersionNumber, WhenChanged

# Eventuele RODC-krbtgt accounts in beeld brengen
Get-ADUser -Filter 'SamAccountName -like "krbtgt_*"' -Properties PasswordLastSet, msDS-KeyVersionNumber |
    Select-Object SamAccountName, PasswordLastSet, msDS-KeyVersionNumber
```

Controleer met `repadmin` of alle domeincontrollers foutloos repliceren voordat je de eerste reset uitvoert.

```cmd safe
repadmin /replsummary
repadmin /showobjmeta SRV-DC01 "CN=krbtgt,CN=Users,DC=contoso,DC=local"
```

Voer nu **Reset 1** uit op een beschrijfbare domeincontroller (bij voorkeur de PDC Emulator). Active Directory negeert de opgegeven tekst en genereert zelf een cryptografisch sterk willekeurig wachtwoord voor `krbtgt`, maar de cmdlet verwacht wel een `SecureString`.

```powershell danger admin
# Reset 1 uitvoeren met een tijdelijke veilige invoer (AD genereert zelf een random sleutel)
$tijdelijkWachtwoord = Read-Host -AsSecureString -Prompt "Voer een tijdelijk complex wachtwoord in voor krbtgt-reset"
Set-ADAccountPassword -Identity "krbtgt" -Reset -NewPassword $tijdelijkWachtwoord -Server "SRV-DC01.contoso.local"
```

Controleer of de wijziging naar alle domeincontrollers is gerepliceerd en wacht daarna minimaal de maximale TGT-levensduur (standaard 10 uur, in grote omgevingen bij voorkeur 24 uur). Voer pas daarna **Reset 2** uit met exact dezelfde opdracht.

```powershell danger admin
# Voer dit PAS uit na minimaal 10-24 uur én bevestigde replicatie van Reset 1
$tijdelijkWachtwoord2 = Read-Host -AsSecureString -Prompt "Voer een tweede tijdelijk wachtwoord in voor krbtgt-reset 2"
Set-ADAccountPassword -Identity "krbtgt" -Reset -NewPassword $tijdelijkWachtwoord2 -Server "SRV-DC01.contoso.local"
```

## Voorbeeld

Onderstaande uitvoer toont de controle van het `krbtgt`-account vóór en ná de dubbele reset op testserver `SRV-DC01.contoso.local`. Het attribuut `msDS-KeyVersionNumber` stijgt bij elke reset met 1 (of 2 in oudere functionele niveaus).

```text output
PS C:\> Get-ADUser -Identity "krbtgt" -Properties PasswordLastSet, msDS-KeyVersionNumber | Format-List

SamAccountName        : krbtgt
PasswordLastSet       : 8-12-2026 09:14:22
msDS-KeyVersionNumber : 4

C:\> repadmin /showobjmeta SRV-DC01 "CN=krbtgt,CN=Users,DC=contoso,DC=local" | findstr /i "unicodePwd msDS-KeyVersionNumber"
     65421   Default-First-Site-Name\SRV-DC01    65421 2026-12-08 09:14:22    4 unicodePwd
     65422   Default-First-Site-Name\SRV-DC01    65422 2026-12-08 09:14:22    4 msDS-KeyVersionNumber

PS C:\> # Na Reset 1 (09:30) en Reset 2 (volgende dag 09:45):
PS C:\> Get-ADUser -Identity "krbtgt" -Properties PasswordLastSet, msDS-KeyVersionNumber | Format-List

SamAccountName        : krbtgt
PasswordLastSet       : 9-12-2026 09:45:10
msDS-KeyVersionNumber : 6
```

## Veelvoorkomende fouten

- **Twee keer achter elkaar resetten zonder wachttijd:** Als Reset 2 binnen enkele minuten na Reset 1 plaatsvindt, worden alle bestaande TGT's in het hele domein ongeldig. Gebruikers en services ervaren direct authenticatiefouten (onder andere Kerberos-fouten bij IIS, SQL en SMB) totdat tickets zijn vernieuwd of computers zijn herstart.
- **Replicatieachterstand niet vooraf gecontroleerd:** Wanneer een domeincontroller op een nevenvestiging nog niet is bijgewerkt na Reset 1, kan een tweede reset leiden tot ongeldige Kerberos-tickets (`KRB_AP_ERR_MODIFIED`) tussen sites.
- **RODC-accounts vergeten bij een breder incident:** Het resetten van het hoofdaccount `krbtgt` reset niet automatisch de afzonderlijke `krbtgt_<nummer>`-accounts van Read-Only Domain Controllers.
- **Verkeerde TGT-levensduur aangenomen:** Standaard is de maximale TGT-levensduur 10 uur, maar als dit via de Default Domain Policy is verhoogd naar bijvoorbeeld 24 uur, moet de wachttijd tussen beide resets minimaal even lang zijn.

## Controle achteraf

Controleer op alle domeincontrollers of het nieuwe `msDS-KeyVersionNumber` en de laatste wijzigingsdatum gelijk zijn en verifieer de Kerberos-werking.

```powershell safe
$dcs = Get-ADDomainController -Filter *
foreach ($dc in $dcs) {
    $krbtgt = Get-ADUser -Identity "krbtgt" -Server $dc.HostName -Properties PasswordLastSet, msDS-KeyVersionNumber
    [PSCustomObject]@{
        DomainController = $dc.HostName
        PasswordLastSet  = $krbtgt.PasswordLastSet
        KeyVersion       = $krbtgt.'msDS-KeyVersionNumber'
    }
}
```

Controleer dat elke domeincontroller in de tabel exact hetzelfde `KeyVersion`-nummer en dezelfde `PasswordLastSet`-tijdstippen toont. Draai daarnaast op een werkstation `klist purge` gevolgd door `klist` om te bevestigen dat nieuwe TGT's probleemloos worden uitgegeven.
---
id: wsrv-ad-usn-rollback-voorkomen-herstellen
title: Active Directory USN Rollback herkennen, voorkomen bij VM-snapshots en herstellen
category: windows-server
subcategory: Active Directory
description: Herken een Active Directory USN Rollback na een onveilige VM-snapshot, controleer VM-GenerationID en voer het ondersteunde herstel uit.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Hyper-V]
tags: [usn rollback, vm-generationid, active directory, replicatie, snapshots, event id 2095, dcdiag, repadmin]
wp: [B1-K2-W2, P2-K2-W2]
related: [ad-replicatie-repadmin-dcdiag, ad-systemstate-backup-authoritative-restore, ad-tombstone-lingering-objects, wsrv-ad-metadata-cleanup-mislukte-dc]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke Active Directory-domeincontroller houdt lokale wijzigingen bij met een oplopende 64-bits teller: het Update Sequence Number (USN). Replicatiepartners onthouden het hoogste USN dat zij van elke andere domeincontroller hebben ontvangen. Wanneer een gevirtualiseerde domeincontroller wordt teruggezet via een niet-AD-bewuste VM-snapshot of schijfkopie, springt het lokale USN terug naar een lagere waarde: een **USN Rollback**.

Zonder bescherming zouden replicatiepartners nieuwe wijzigingen op de teruggezette DC overslaan, wat leidt tot blijvende inconsistenties en lingering objects. Zodra Active Directory een USN Rollback detecteert, zet de DC zichzelf in quarantaine door Netlogon te pauzeren, de registersleutel `Dsa Not Writable` op `4` te zetten en replicatie te stoppen. Sinds Windows Server 2012 voorkomt **VM-GenerationID** dit probleem op ondersteunde hypervisors (zoals Hyper-V en VMware vSphere) door automatisch een nieuwe `InvocationID` te genereren en de RID-pool te verversen na een snapshot-herstel.

| Component / Indicator | Normale status | Status bij USN Rollback | Betekenis |
| --- | --- | --- | --- |
| Directory Service Log | Geen kritieke replicatiefouten | **Event ID 2095** | Partner detecteert lager USN dan eerder gerepliceerd |
| `Dsa Not Writable` (register) | Niet aanwezig of `0` | `4` | DC blokkeert lokale schrijfacties en pauzeert Netlogon |
| `msDS-GenerationId` (AD) | Aanwezig op VM-DC | Ontbreekt of niet bijgewerkt | Hypervisor ondersteunt VM-GenerationID niet |
| Replicatiestatus (`repadmin`) | 0 fouten | Fout `8456` / `8457` | Inkomende en uitgaande replicatie uitgeschakeld |

Gebruik VM-snapshots nooit als back-upstrategie voor domeincontrollers. Maak altijd AD-bewuste System State-back-ups en controleer of je hypervisor VM-GenerationID correct doorgeeft.

## Stappenplan

Controleer eerst in het `Directory Service`-logboek en het register of er sprake is van een USN Rollback (Event ID 2095) en of VM-GenerationID op de domeincontrollers actief is.

```powershell safe
# Controleer op USN Rollback-gebeurtenissen in het Directory Service-logboek
Get-WinEvent -FilterHashtable @{
    LogName = 'Directory Service'
    Id      = 2095, 2103, 1113
} -MaxEvents 15 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message

# Controleer of de DC zichzelf op alleen-lezen (Dsa Not Writable) heeft gezet
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters" -Name "Dsa Not Writable" -ErrorAction SilentlyContinue

# Controleer of VM-GenerationID actief is op alle domeincontrollers
Import-Module ActiveDirectory
Get-ADDomainController -Filter * | ForEach-Object {
    $comp = Get-ADComputer -Identity $_.Name -Properties msDS-GenerationId
    [PSCustomObject]@{
        DC           = $_.HostName
        GenerationId = if ($comp.'msDS-GenerationId') { "Aanwezig" } else { "Niet gevonden" }
    }
}
```

Controleer vervolgens de replicatiestatus en de Up-to-Dateness Vector (`showutdvec`) vanaf een gezonde domeincontroller om te bepalen welke DC is geraakt.

```cmd safe
repadmin /showrepl SRV-DC02.contoso.local
repadmin /showutdvec SRV-DC01.contoso.local DC=contoso,DC=local
```

Wanneer een USN Rollback daadwerkelijk is opgetreden (Event ID 2095 en `Dsa Not Writable = 4`), mag je de registersleutel **niet** handmatig verwijderen om de DC weer te forceren. De enige door Microsoft ondersteunde herstelmethode is het isoleren en geforceerd demoten van de getroffen DC, gevolgd door metadata cleanup en een schone herinstallatie.

```powershell danger admin
# Voer dit alleen uit op de getroffen, geïsoleerde domeincontroller (bijv. SRV-DC02)
# Stap 1: Controleer eerst op een gezonde DC of deze DC geen FSMO-rollen bezit
Uninstall-ADDSDomainController -ForceRemoval -LocalAdministratorPassword (Read-Host -AsSecureString -Prompt "Nieuw lokaal Administrator-wachtwoord") -Force
```

Voer na het verwijderen van de getroffen DC op een gezonde domeincontroller een metadata cleanup uit (indien nog objecten resteren) en controleer de overige domeincontrollers op lingering objects voordat je een nieuwe DC promoot.

```cmd admin
repadmin /removelingeringobjects SRV-DC03.contoso.local <GUID-van-gezonde-DC> DC=contoso,DC=local /advisory_mode
```

## Voorbeeld

Onderstaande uitvoer toont een gedetecteerde USN Rollback op domeincontroller `SRV-DC02.contoso.local` en de controle van `msDS-GenerationId` op de domeincontrollers in het domein.

```text output
PS C:\> Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters" -Name "Dsa Not Writable"

Dsa Not Writable : 4
PSPath           : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Services\NTDS\Parameters

PS C:\> Get-WinEvent -FilterHashtable @{LogName='Directory Service'; Id=2095} -MaxEvents 1 | Format-List TimeCreated, Id, Message

TimeCreated : 9-12-2026 08:42:17
Id          : 2095
Message     : Active Directory Domain Services has detected a USN rollback on this domain controller.
              Inbound and outbound replication have been paused to prevent Active Directory corruption.

PS C:\> # Overzicht VM-GenerationID op gezonde omgeving:
DC                       GenerationId
--                       ------------
SRV-DC01.contoso.local   Aanwezig
SRV-DC03.contoso.local   Aanwezig
```

## Veelvoorkomende fouten

- **Handmatig `Dsa Not Writable` op `0` zetten:** Het verwijderen of resetten van deze registerwaarde omzeilt de beveiliging maar lost de USN-divergentie niet op. Hierdoor ontstaan onzichtbare replicatiegaten en verweesde objecten in het hele forest.
- **Vergeten FSMO-rollen te controleren voor geforceerde demotie:** Als de getroffen DC ook een FSMO-rolhouder was (zoals RID Master of PDC Emulator), moeten deze rollen eerst worden overgenomen (seize) op een gezonde DC.
- **Oude schijf of snapshot opnieuw opstarten in het netwerk:** Start een VM na een USN Rollback nooit opnieuw op in het productienetwerk na metadata cleanup; formatteer de VM en bouw de DC opnieuw op.
- **Blind vertrouwen op snapshots ondanks VM-GenerationID:** VM-GenerationID beschermt alleen bij ondersteunde hypervisors en reguliere snapshots, niet bij rauwe opslagkopieën (SAN-clones) of het handmatig kopiëren van een VHDX-bestand.

## Controle achteraf

Controleer op de overgebleven (en eventueel opnieuw geïnstalleerde) domeincontrollers of de replicatie en SYSVOL volledig gezond zijn en geen USN-fouten meer optreden.

```cmd safe
repadmin /replsummary
dcdiag /test:replications /test:netlogons /test:advertising
```

Controleer in de uitvoer dat `Fails` overal op `0` staat, alle `dcdiag`-tests de status `passed` tonen en er geen nieuwe gebeurtenissen met Event ID `2095` in het `Directory Service`-logboek verschijnen.
---
id: wsrv-ad-sid-history-migratie-opschonen
title: SID History in Active Directory: werking bij domeinmigratie, risico's en opschonen
category: windows-server
subcategory: Active Directory
description: Inventariseer en verwijder oude sIDHistory-waarden na een Active Directory-domeinmigratie om beveiligingsrisico's en token bloat te voorkomen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Kerberos]
tags: [sid history, admt, domeinmigratie, sid filtering, active directory, privilege escalation, token bloat, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [ad-trusts-forest-domein-concept-beheer, wsrv-ad-kerberos-token-bloat-maxtokensize, kerberos-ntlm-authenticatie-klist, ad-gezondheidscheck-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het meervoudige Active Directory-attribuut `sIDHistory` wordt gebruikt tijdens domein- en forestmigraties (bijvoorbeeld met de Active Directory Migration Tool, ADMT). Wanneer een gebruiker of groep naar een nieuw domein wordt gemigreerd, krijgt het object een nieuwe Security Identifier (SID). Door de oude SID op te slaan in `sIDHistory` behoudt de gebruiker tijdelijk toegang tot bestaande bestandsservers, shares en applicaties die nog rechten op basis van het brondomein gebruiken.

Zodra de migratie is afgerond en machtigingen (ACL's) op resources zijn omgezet naar het nieuwe domein, vormt achtergebleven `sIDHistory` een direct risico. Enerzijds vergroot elke opgeslagen SID de omvang van het Kerberos-toegangstoken (token bloat), anderzijds kunnen oude beheerders-SID's of misbruik van SID History leiden tot onbedoelde privilege escalation over trusts heen. Het tijdig inventariseren en opschonen van `sIDHistory` is daarom een essentieel onderdeel van nazorg bij migraties.

| Aspect | Tijdens migratie | Na afronding migratie | Aanbevolen actie |
| --- | --- | --- | --- |
| `sIDHistory` op gebruikers/groepen | Noodzakelijk voor naadloze toegang | Onnodige ballast en veiligheidsrisico | Inventariseren en verwijderen na re-ACLing |
| SID Filtering op trusts | Soms tijdelijk aangepast voor migratie | Moet altijd ingeschakeld zijn | Verifiëren met `netdom trust /quarantine` |
| ACL's op fileservers/apps | Bevatten nog SID's van brondomein | Omgezet naar SID's van doeldomein | Eerst resources vertalen, daarna `sIDHistory` legen |
| Kerberos PAC-omvang | Neemt toe met ~40 bytes per oude SID | Onnodig groot bij veel historische SID's | Opschonen voorkomt HTTP 400 en aanmeldproblemen |

Verwijder `sIDHistory` altijd gefaseerd (eerst bij een pilotgroep) en pas nadat is bevestigd dat alle servers, werkstations en applicaties zijn voorzien van machtigingen uit het nieuwe domein.

## Stappenplan

Inventariseer eerst alle gebruikers- en groepsobjecten in het domein die nog een of meer waarden in het attribuut `sIDHistory` bezitten en exporteer dit overzicht als back-up.

```powershell safe
Import-Module ActiveDirectory

# Alle gebruikers met sIDHistory inventariseren
$gebruikersMetSidHistory = Get-ADUser -Filter 'SIDHistory -like "*"' -Properties SIDHistory |
    Select-Object SamAccountName, DistinguishedName, @{Name='SIDHistory';Expression={$_.SIDHistory -join ';'}}

$gebruikersMetSidHistory | Format-Table -AutoSize

# Alle groepen met sIDHistory inventariseren
$groepenMetSidHistory = Get-ADGroup -Filter 'SIDHistory -like "*"' -Properties SIDHistory |
    Select-Object SamAccountName, DistinguishedName, @{Name='SIDHistory';Expression={$_.SIDHistory -join ';'}}

$groepenMetSidHistory | Format-Table -AutoSize
```

Maak een CSV-export voordat je wijzigingen doorvoert, zodat je precies weet welke SID's per object aanwezig waren.

```powershell change admin
$exportPad = "C:\Beheer\SIDHistory-Backup.csv"
New-Item -Path "C:\Beheer" -ItemType Directory -Force | Out-Null

Get-ADObject -LDAPFilter "(sIDHistory=*)" -Properties ObjectClass, SamAccountName, sIDHistory |
    Select-Object ObjectClass, SamAccountName, DistinguishedName, @{Name='SIDHistory';Expression={$_.sIDHistory -join ';'}} |
    Export-Csv -Path $exportPad -NoTypeInformation -Encoding UTF8
```

Verwijder vervolgens `sIDHistory` eerst bij een individueel testaccount of pilotgroep en controleer of toegang tot netwerkshares en applicaties blijft werken.

```powershell change admin
# Enkele gebruiker opschonen
$gebruiker = Get-ADUser -Identity "j.jansen" -Properties SIDHistory
foreach ($oudeSid in $gebruiker.SIDHistory) {
    Set-ADUser -Identity $gebruiker.DistinguishedName -Remove @{ sIDHistory = $oudeSid.Value }
}

# Enkele groep opschonen
$groep = Get-ADGroup -Identity "GRP-Financien" -Properties SIDHistory
foreach ($oudeSid in $groep.SIDHistory) {
    Set-ADGroup -Identity $groep.DistinguishedName -Remove @{ sIDHistory = $oudeSid.Value }
}
```

Controleer tot slot of SID Filtering (Quarantine) op externe en forest-trusts correct is ingeschakeld zodat vreemde SID's niet over trusts kunnen worden misbruikt.

```cmd safe
netdom trust contoso.local /domain:partner.local /quarantine
```

## Voorbeeld

Onderstaande uitvoer toont de inventarisatie en het opschonen van `sIDHistory` op testserver `SRV-DC01.contoso.local` na een migratie vanuit een voormalig domein.

```text output
PS C:\> Get-ADUser -Filter 'SIDHistory -like "*"' -Properties SIDHistory | Select-Object SamAccountName, SIDHistory

SamAccountName SIDHistory
-------------- ----------
j.jansen       {S-1-5-21-1987654321-1122334455-998877665-1402}
m.devries      {S-1-5-21-1987654321-1122334455-998877665-1418}

PS C:\> # Na het uitvoeren van Set-ADUser -Remove voor j.jansen:
PS C:\> Get-ADUser -Identity "j.jansen" -Properties SIDHistory | Select-Object SamAccountName, SIDHistory

SamAccountName SIDHistory
-------------- ----------
j.jansen       {}

C:\> netdom trust contoso.local /domain:partner.local /quarantine
SID filtering is enabled for this trust. Only SIDs from the trusted domain will be accepted for authorization data returned during authentication.
```

## Veelvoorkomende fouten

- **Toegangsverlies op bestandsservers na opschonen:** Wanneer `sIDHistory` wordt verwijderd voordat NTFS- en share-machtigingen op oude servers zijn omgezet naar het nieuwe domein, verliezen gebruikers direct toegang. Voer altijd eerst security translation uit.
- **Vergeten dat ook groepen `sIDHistory` kunnen bevatten:** Veel beheerders filteren alleen met `Get-ADUser`, waardoor gemigreerde beveiligingsgroepen met oude SID's achterblijven. Gebruik `Get-ADObject -LDAPFilter "(sIDHistory=*)"` voor een volledig overzicht.
- **Gebruikers testen zonder nieuw Kerberos-ticket:** Na het verwijderen van `sIDHistory` blijft de oude SID nog in het bestaande Kerberos-ticket staan totdat de gebruiker zich af- en aanmeldt (of `klist purge` uitvoert).
- **SID Filtering uitgeschakeld laten na migratie:** Als tijdens een migratie `/quarantine:No` of `EnableSIDHistory` is gebruikt op een trust, vergeet dan niet dit na afloop direct weer te verscherpen.

## Controle achteraf

Controleer met een read-only LDAP-query of er nog onverwachte objecten met `sIDHistory` in het domein bestaan.

```powershell safe
$resterend = Get-ADObject -LDAPFilter "(sIDHistory=*)" -Properties ObjectClass, SamAccountName, sIDHistory
Write-Output "Aantal objecten met sIDHistory: $($resterend.Count)"
$resterend | Select-Object ObjectClass, SamAccountName, DistinguishedName | Format-Table -AutoSize
```

Controleer dat het aantal objecten overeenkomt met je verwachting (idealiter `0` na volledige afronding van de migratie) en laat een testgebruiker na opnieuw aanmelden met `whoami /groups` bevestigen dat de oude domein-SID's niet meer in het token staan.
---
id: wsrv-ad-kerberos-token-bloat-maxtokensize
title: Kerberos Token Bloat diagnosticeren en MaxTokenSize aanpassen bij veel groepslidmaatschappen
category: windows-server
subcategory: Active Directory
description: Bereken de Kerberos-tokengrootte van gebruikers, herken token bloat en pas MaxTokenSize veilig aan als tijdelijke maatregel.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, Kerberos]
tags: [kerberos, token bloat, maxtokensize, groepslidmaatschappen, iis, http 400, active directory, klist]
wp: [B1-K2-W2, P2-K2-W2]
related: [kerberos-ntlm-authenticatie-klist, wsrv-ad-sid-history-migratie-opschonen, ad-gezondheidscheck-procedure, wsrv-ad-adws-powershell-poort-9389]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker lid is van zeer veel Active Directory-beveiligingsgroepen (direct én via geneste groepen) of veel `sIDHistory`-waarden heeft, groeit de Privilege Attribute Certificate (PAC) in het Kerberos-ticket. Zodra de totale omvang van het Kerberos-token de geconfigureerde bufferlimiet overschrijdt, ontstaat **Kerberos Token Bloat**.

Typische symptomen zijn `HTTP 400 - Bad Request (Request Header Too Long)` bij IIS-webapplicaties met Windows-authenticatie, mislukte Group Policy-verwerking, toegangsfouten op SMB-shares of onverklaarbare aanmeldproblemen. Sinds Windows Server 2012 is de standaardwaarde van `MaxTokenSize` verhoogd van 12.000 naar **48.000 bytes**. Het verhogen naar maximaal **65.535 bytes** kan directe storingen oplossen, maar blijft een tijdelijke pleister; de structurele oplossing is het opschonen van groepslidmaatschappen en `sIDHistory`.

| Parameter / Onderdeel | Registerpad of Locatie | Standaard (WS 2022/2025) | Maximaal aanbevolen |
| --- | --- | --- | --- |
| `MaxTokenSize` | `HKLM\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters` | `48000` bytes (decimaal) | `65535` bytes |
| `MaxFieldLength` (IIS/HTTP.sys) | `HKLM\SYSTEM\CurrentControlSet\Services\HTTP\Parameters` | `16384` bytes | `65534` bytes |
| `MaxRequestBytes` (IIS/HTTP.sys) | `HKLM\SYSTEM\CurrentControlSet\Services\HTTP\Parameters` | `16384` bytes | `65534` tot `16777216` bytes |
| Groeps-SID in token | Globale groep (zelfde domein): ~8 bytes; Domain Local / Universal / `sIDHistory`: ~40 bytes | Afhankelijk van lidmaatschappen | Doel: ruim onder 1000 groepen |

Houd er rekening mee dat een wijziging van `MaxTokenSize` alleen werkt als deze wordt toegepast op zowel de client als de doelservers (zoals IIS- of bestandsservers) via Group Policy, gevolgd door een herstart.

## Stappenplan

Bepaal eerst hoeveel beveiligingsgroepen een getroffen gebruiker daadwerkelijk in zijn Kerberos-token meekrijgt via het berekende attribuut `tokenGroups` in Active Directory.

```powershell safe
Import-Module ActiveDirectory

$gebruiker = Get-ADUser -Identity "p.bakker" -Properties tokenGroups, SIDHistory
$aantalTokenGroepen = $gebruiker.tokenGroups.Count
$aantalSidHistory   = $gebruiker.SIDHistory.Count

# Ruwe bovengrens-schatting van de tokengrootte in bytes (conservatief 40 bytes per SID + 1200 overhead)
$geschatteGrootte = 1200 + ($aantalTokenGroepen * 40) + ($aantalSidHistory * 40)

[PSCustomObject]@{
    SamAccountName      = $gebruiker.SamAccountName
    TokenGroepen        = $aantalTokenGroepen
    SIDHistoryAantal    = $aantalSidHistory
    GeschatteBytesMax   = $geschatteGrootte
}
```

Controleer op de client of server wat de huidige `MaxTokenSize`-instelling is en bekijk eventuele Kerberos-fouten in het systeemlogboek.

```powershell safe
# Huidige MaxTokenSize opvragen (ontbreken betekent standaard 48000 bytes)
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters" -Name "MaxTokenSize" -ErrorAction SilentlyContinue

# Kerberos-gerelateerde waarschuwingen en fouten controleren
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'Microsoft-Windows-Security-Kerberos'
} -MaxEvents 15 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Als directe verlichting nodig is terwijl je groepen opschoont, verhoog je `MaxTokenSize` op de betrokken servers en werkstations (bij voorkeur uitgerold via GPO Preferences) naar `65535` bytes.

```powershell change admin
$kerbPad = "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters"
New-ItemProperty -Path $kerbPad -Name "MaxTokenSize" -PropertyType DWord -Value 65535 -Force | Out-Null

# Alleen op IIS-webservers bij HTTP 400 (Request Header Too Long): ook HTTP.sys-limieten verhogen
$httpPad = "HKLM:\SYSTEM\CurrentControlSet\Services\HTTP\Parameters"
New-ItemProperty -Path $httpPad -Name "MaxFieldLength" -PropertyType DWord -Value 65534 -Force | Out-Null
New-ItemProperty -Path $httpPad -Name "MaxRequestBytes" -PropertyType DWord -Value 65534 -Force | Out-Null
```

Herstart de betrokken server(s) of client(s) zodat LSA en HTTP.sys de nieuwe buffergrenzen inlezen. Plan daarna direct een opruimactie voor geneste groepen en ongebruikte groepslidmaatschappen.

## Voorbeeld

Onderstaande uitvoer toont de diagnose op `SRV-DC01.contoso.local` voor een beheeraccount met extreem veel geneste groepen en het controleren van de nieuwe registerwaarde op webserver `SRV-WEB01`.

```text output
PS C:\> # Diagnose van het account p.bakker
SamAccountName    : p.bakker
TokenGroepen      : 942
SIDHistoryAantal  : 14
GeschatteBytesMax : 39440

PS C:\> # Na aanpassing van MaxTokenSize op SRV-WEB01:
PS C:\> Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters" -Name "MaxTokenSize"

MaxTokenSize : 65535
PSPath       : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters
```

## Veelvoorkomende fouten

- **`MaxTokenSize` boven `65535` instellen:** Waarden hoger dan 65.535 bytes worden afgeraden en veroorzaken nieuwe problemen bij oudere applicaties, proxies en netwerkcomponenten die de Kerberos-header niet kunnen verwerken.
- **Alleen op domeincontrollers aanpassen:** `MaxTokenSize` moet aanwezig zijn op de clients én op de applicatie- of bestandsservers die het token verwerken; alleen aanpassen op de DC lost HTTP 400-fouten op IIS niet op.
- **Alleen `MemberOf` tellen in plaats van `tokenGroups`:** Het attribuut `MemberOf` toont enkel directe lidmaatschappen. Geneste groepen, ingebouwde groepen en `sIDHistory` worden alleen volledig zichtbaar via `tokenGroups` of `whoami /groups`.
- **Vergeten te herstarten na registerwijziging:** Zowel LSA (Kerberos) als de `HTTP.sys`-driver lezen deze instellingen alleen tijdens het opstarten van het besturingssysteem.

## Controle achteraf

Controleer op een werkstation van de gebruiker het werkelijke aantal groepen in de actieve sessie en verifieer op de webserver dat zowel `MaxTokenSize` als de HTTP.sys-waarden actief zijn.

```cmd safe
whoami /groups /fo list | find /c "Group Name:"
klist
```

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters" -Name "MaxTokenSize" -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\HTTP\Parameters" -Name "MaxFieldLength", "MaxRequestBytes" -ErrorAction SilentlyContinue
```

Controleer dat de gebruiker na herstart foutloos kan aanmelden op de IIS-applicatie (geen HTTP 400 meer) en dat het aantal groepen in `whoami /groups` na de opruimactie structureel is gedaald.
---
id: wsrv-ad-rodc-password-replication-policy
title: RODC Password Replication Policy (PRP) configureren en gecachte wachtwoorden controleren
category: windows-server
subcategory: Active Directory
description: Configureer de Allow- en Deny-lijsten van de Password Replication Policy op een RODC en controleer welke wachtwoorden zijn gecachet.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory]
tags: [rodc, password replication policy, prp, krbtgt, active directory, branch office, powershell, wachtwoordcache]
wp: [B1-K2-W1, P2-K1-W2]
related: [ad-rodc-read-only-domain-controller, wsrv-ad-krbtgt-wachtwoord-dubbel-resetten, ad-replicatie-repadmin-dcdiag, windows-server-ad-fine-grained-lockout-audit]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Read-Only Domain Controller (RODC) wordt ingezet op fysiek minder goed beveiligde locaties, zoals nevenvestigingen of een DMZ. Om het risico bij fysieke diefstal van de server te beperken, slaat een RODC standaard geen wachtwoorden van gebruikers of computers op. Alleen accounts die expliciet zijn toegestaan via de **Password Replication Policy (PRP)** mogen hun wachtwoordhash op de RODC cachen.

De PRP werkt met een Allow-lijst en een Deny-lijst, waarbij **Deny altijd voorrang heeft op Allow**. Standaard staan geprivilegieerde groepen zoals Domain Admins, Enterprise Admins en Server Operators in de ingebouwde groep `Denied RODC Password Replication Group`. Door per vestiging een specifieke groep aan de Allow-lijst toe te voegen, kunnen lokale gebruikers ook bij een korte WAN-storing blijven aanmelden zonder dat gevoelige beheeraccounts ooit op de RODC belanden.

| Cmdlet / Tool | Functie | Invloed op omgeving |
| --- | --- | --- |
| `Get-ADDomainControllerPasswordReplicationPolicy` | Toont huidige Allow- of Deny-lijst van een RODC | Alleen-lezen |
| `Add-ADDomainControllerPasswordReplicationPolicy` | Voegt groepen of accounts toe aan Allow- of Deny-lijst | Wijzigt RODC-beleid |
| `Get-ADDomainControllerPasswordReplicationPolicyUsage` | Toont gecachte (`RevealedAccounts`) of geauthenticeerde accounts | Alleen-lezen |
| `repadmin /prp check` | Test vooraf of een specifiek account mag worden gecachet | Alleen-lezen |

Controleer regelmatig de lijst met gecachte accounts (`RevealedAccounts`). Als een RODC ooit wordt gestolen of gecompromitteerd, weet je dankzij dit overzicht exact welke wachtwoorden je direct moet resetten.

## Stappenplan

Bekijk eerst de huidige Allow- en Deny-lijsten van de RODC (in dit voorbeeld `SRV-RODC01`) en controleer welke accounts momenteel al zijn gecachet.

```powershell safe
Import-Module ActiveDirectory

# Huidige Allow- en Deny-lijsten opvragen
Get-ADDomainControllerPasswordReplicationPolicy -Identity "SRV-RODC01" -Allowed |
    Select-Object Name, ObjectClass

Get-ADDomainControllerPasswordReplicationPolicy -Identity "SRV-RODC01" -Denied |
    Select-Object Name, ObjectClass

# Controleren welke accounts daadwerkelijk een gecachet wachtwoord op de RODC hebben
Get-ADDomainControllerPasswordReplicationPolicyUsage -Identity "SRV-RODC01" -RevealedAccounts |
    Select-Object Name, SamAccountName, ObjectClass
```

Voeg vervolgens de beveiligingsgroep met lokale vestigingsgebruikers (en eventueel vestigingswerkstations) toe aan de Allow-lijst van de RODC. Voeg gevoelige service-accounts of extra beheergroepen expliciet toe aan de Deny-lijst.

```powershell change admin
# Vestigingsgroep toestaan voor wachtwoordcaching op SRV-RODC01
Add-ADDomainControllerPasswordReplicationPolicy -Identity "SRV-RODC01" `
    -AllowedList "GRP-Vestiging-Utrecht-Users", "GRP-Vestiging-Utrecht-Computers"

# Extra gevoelige groep expliciet uitsluiten (Deny wint altijd van Allow)
Add-ADDomainControllerPasswordReplicationPolicy -Identity "SRV-RODC01" `
    -DeniedList "GRP-ServiceAccounts-Kritiek"
```

Wil je de wachtwoorden van een specifieke groep alvast vooraf (prepopulate) naar de RODC pushen vóórdat gebruikers op de vestiging inloggen, gebruik dan `repadmin /rodcpwdrepl`.

```cmd admin
repadmin /rodcpwdrepl SRV-RODC01.contoso.local SRV-DC01.contoso.local "CN=j.jansen,OU=Utrecht,DC=contoso,DC=local"
```

## Voorbeeld

Onderstaande uitvoer toont de evaluatie van de PRP voor een gebruiker en het overzicht van gecachte accounts op `SRV-RODC01.contoso.local`.

```text output
PS C:\> Get-ADDomainControllerPasswordReplicationPolicy -Identity "SRV-RODC01" -Allowed | Format-Table Name, ObjectClass

Name                                ObjectClass
----                                -----------
Allowed RODC Password Replication.. group
GRP-Vestiging-Utrecht-Users         group
GRP-Vestiging-Utrecht-Computers     group

C:\> repadmin /prp check SRV-RODC01.contoso.local j.jansen
Account j.jansen is allowed to replicate its password to SRV-RODC01.contoso.local.
Policy evaluation: Allowed by group GRP-Vestiging-Utrecht-Users.

PS C:\> Get-ADDomainControllerPasswordReplicationPolicyUsage -Identity "SRV-RODC01" -RevealedAccounts | Format-Table SamAccountName, ObjectClass

SamAccountName ObjectClass
-------------- -----------
SRV-RODC01$    computer
krbtgt_41892   user
j.jansen       user
PC-UTR-014$    computer
```

## Veelvoorkomende fouten

- **Gebruiker staat zowel in Allow als in Deny:** Omdat Deny altijd voorrang heeft, wordt het wachtwoord niet gecachet als de gebruiker (direct of via een geneste groep) lid is van een groep op de Deny-lijst, zoals `Domain Admins` of `Account Operators`.
- **Verwachten dat wachtwoorden direct na toevoegen gecachet zijn:** Het toevoegen van een groep aan de Allow-lijst cachet niet automatisch bestaande wachtwoorden. Caching gebeurt pas wanneer de gebruiker inlogt via de RODC of wanneer je expliciet `repadmin /rodcpwdrepl` uitvoert.
- **Werkstationaccounts vergeten in de Allow-lijst:** Als alleen gebruikers in de Allow-lijst staan en niet de computeraccounts van de vestiging, kunnen domein-werkstations bij een WAN-uitval alsnog authenticatieproblemen krijgen.
- **Te ruime groepen toevoegen (zoals `Domain Users`):** Door alle domeingebruikers toe te staan verliest de RODC zijn beveiligingsvoordeel. Beperk de Allow-lijst strikt tot de accounts die fysiek op die locatie werken.

## Controle achteraf

Controleer voor een gewone vestigingsgebruiker én voor een domeinbeheerder hoe de RODC het beleid evalueert en controleer de lijst met gecachte wachtwoorden.

```cmd safe
repadmin /prp check SRV-RODC01.contoso.local j.jansen
repadmin /prp check SRV-RODC01.contoso.local Administrator
repadmin /prp view SRV-RODC01.contoso.local reveal
```

Controleer in de uitvoer dat de vestigingsgebruiker `allowed` teruggeeft, het `Administrator`-account `denied` teruggeeft en dat in de `reveal`-lijst geen enkel beheerdersaccount voorkomt.
---
id: wsrv-ad-metadata-cleanup-mislukte-dc
title: Active Directory metadata cleanup uitvoeren na een onherstelbaar uitgevallen domeincontroller
category: windows-server
subcategory: Active Directory
description: Verwijder achtergebleven Active Directory- en DNS-metadata van een definitief uitgevallen domeincontroller met ntdsutil en PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, DNS]
tags: [metadata cleanup, ntdsutil, domeincontroller, active directory, dns, sites and services, disaster recovery, ad-beheer]
wp: [B1-K2-W2, P2-K2-W2]
related: [ad-domeincontroller-verwijderen-demoten, wsrv-ad-fsmo-seize-noodprocedure, ad-replicatie-repadmin-dcdiag, wsrv-ad-usn-rollback-voorkomen-herstellen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een domeincontroller onherstelbaar uitvalt door bijvoorbeeld een hardware- of opslagstoring en niet meer regulier gedemote kan worden met `Uninstall-ADDSDomainController`, blijven zijn objecten achter in Active Directory en DNS. Deze verweesde metadata — waaronder het `NTDS Settings`-object, het serverobject in Sites and Services, het computeraccount en DNS SRV/A-records — veroorzaakt aanhoudende replicatiefouten en vertraagde aanmeldingen van clients.

Met een **metadata cleanup** verwijder je alle verwijzingen naar de uitgevallen domeincontroller op een nette manier via een gezonde domeincontroller. Sinds Windows Server 2008 ruimt `ntdsutil` (of het verwijderen van het DC-computeraccount in ADUC) het grootste deel van de AD-objecten automatisch op, inclusief het toewijzen van eventuele FSMO-rollen of waarschuwingen daarover. Controleer echter altijd vooraf of de uitgevallen DC FSMO-rollen bezat en ruim na afloop eventuele overgebleven DNS-records handmatig op.

| Onderdeel | Locatie in AD / DNS | Wordt opgeruimd door `ntdsutil` | Extra controle nodig |
| --- | --- | --- | --- |
| `NTDS Settings` & Serverobject | `CN=Sites,CN=Configuration,...` | Ja (NTDS-object en replicatielinks) | Leeg serverobject in Sites & Services controleren |
| Computeraccount van DC | `OU=Domain Controllers` | Ja (in moderne Windows Server) | Verifiëren met `Get-ADDomainController` |
| DFSR-lidmaatschap (`SYSVOL`) | `CN=Domain System Volume,CN=DFSR-GlobalSettings` | Meestal automatisch | Controleren met `dfsrdiag` of ADUC |
| DNS-records (`A`, `NS`, `SRV`, `CNAME`) | Forward Lookup Zone & `_msdcs.<domein>` | Gedeeltelijk | Handmatig nalopen met `Get-DnsServerResourceRecord` |

Belangrijk: start een domeincontroller waarvan metadata cleanup is uitgevoerd **nooit** meer op in het productienetwerk. Formatteer de schijf of verwijder de VM definitief.

## Stappenplan

Controleer eerst vanaf een gezonde domeincontroller (`SRV-DC01`) of de uitgevallen domeincontroller (`SRV-DC02`) geen FSMO-rollen bezit. Als dat wel zo is, voer dan eerst een FSMO-seize uit.

```cmd safe
netdom query fsmo
repadmin /replsummary
```

Voer nu de metadata cleanup uit met `ntdsutil` in een verhoogde opdrachtprompt op `SRV-DC01.contoso.local`. Gebruik de interactieve subcommando's om de uitgevallen server (`SRV-DC02`) te selecteren en te verwijderen.

```cmd danger admin
ntdsutil
metadata cleanup
connections
connect to server SRV-DC01.contoso.local
quit
select operation target
list domains
select domain 0
list sites
select site 0
list servers in site
select server 1
quit
remove selected server
quit
quit
```

Controleer na `ntdsutil` met PowerShell of er nog achtergebleven DNS-records van `SRV-DC02` bestaan in de domeinzone of in `_msdcs.contoso.local` en verwijder deze indien aanwezig.

```powershell safe
Import-Module DnsServer

# Zoek alle DNS-records die nog naar SRV-DC02 verwijzen
Get-DnsServerResourceRecord -ZoneName "contoso.local" |
    Where-Object { $_.HostName -like "*SRV-DC02*" -or $_.RecordData.HostNameAlias -like "*SRV-DC02*" -or $_.RecordData.NameServer -like "*SRV-DC02*" -or $_.RecordData.DomainName -like "*SRV-DC02*" } |
    Format-Table HostName, RecordType, RecordData -AutoSize

Get-DnsServerResourceRecord -ZoneName "_msdcs.contoso.local" |
    Where-Object { $_.RecordData.DomainName -like "*SRV-DC02*" -or $_.RecordData.NameServer -like "*SRV-DC02*" } |
    Format-Table HostName, RecordType, RecordData -AutoSize
```

Verwijder gevonden verouderde A- of NS-records van de uitgevallen DC uit DNS.

```powershell change admin
# Voorbeeld: verouderd A-record van SRV-DC02 verwijderen
Remove-DnsServerResourceRecord -ZoneName "contoso.local" -RRType "A" -Name "SRV-DC02" -Force
```

## Voorbeeld

Onderstaande uitvoer toont het verwijderen van de onbereikbare domeincontroller `SRV-DC02` met `ntdsutil` vanaf `SRV-DC01.contoso.local`.

```text output
metadata cleanup: remove selected server
Transferring / Seizing FSMO roles off the selected server.
Removing FRS metadata for the selected server.
Searching for FRS members under "CN=SRV-DC02,OU=Domain Controllers,DC=contoso,DC=local".
Removing FRS member "CN=SRV-DC02,CN=Domain System Volume (SYSVOL share),CN=File Replication Service,CN=System,DC=contoso,DC=local".
"CN=SRV-DC02,CN=Servers,CN=Default-First-Site-Name,CN=Sites,CN=Configuration,DC=contoso,DC=local" removed from server "SRV-DC01.contoso.local"
```

## Veelvoorkomende fouten

- **Uitgevallen DC later toch weer aanzetten:** Als de oude server na metadata cleanup opnieuw op het netwerk komt, mislukt replicatie direct en kunnen clients foutieve authenticatiepogingen doen. Schakel de VM of server definitief uit vóór de cleanup.
- **Verkeerde serverindex geselecteerd in `ntdsutil`:** Let heel goed op het nummer bij `list servers in site` (begint bij `0`). Controleer het bevestigingsvenster van `remove selected server` altijd dubbel zodat je niet per ongeluk een actieve DC verwijdert.
- **Verouderde `_msdcs` CNAME- of NS-records vergeten in DNS:** Als het NS-record of de GUID-CNAME van de oude DC in DNS blijft staan, blijven domeincontrollers en DNS-clients proberen verbinding te maken met het oude IP-adres.
- **Onvoldoende rechten gebruikt:** Voor een volledige metadata cleanup zijn `Enterprise Admins`-rechten (of `Domain Admins` in een single-domain forest) vereist.

## Controle achteraf

Controleer met PowerShell en `dcdiag` of `SRV-DC02` volledig is verdwenen uit Active Directory en of de replicatie en DNS op de overgebleven domeincontrollers foutloos werken.

```powershell safe
Import-Module ActiveDirectory
Get-ADDomainController -Filter * | Select-Object HostName, Site, IPv4Address, OperationMasterRoles
```

```cmd safe
repadmin /replsummary
dcdiag /test:replications /test:dns
```

Controleer dat de uitgevallen DC niet meer in de uitvoer van `Get-ADDomainController` voorkomt, dat `repadmin /replsummary` `0` fouten meldt en dat `dcdiag` geen verwijzingen meer vindt naar de oude server.
---
id: wsrv-ad-fsmo-seize-noodprocedure
title: FSMO-rollen overnemen (Seize) met ntdsutil wanneer een rolhouder definitief uitvalt
category: windows-server
subcategory: Active Directory
description: Neem FSMO-rollen geforceerd over met PowerShell of ntdsutil wanneer de oorspronkelijke domeincontroller definitief onbereikbaar is.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory]
tags: [fsmo, seize, ntdsutil, move-addirectoryserveroperationmasterrole, pdc emulator, rid master, disaster recovery, active directory]
wp: [B1-K2-W2, P2-K2-W2]
related: [ad-fsmo-rollen-netdom-ntdsutil, wsrv-ad-metadata-cleanup-mislukte-dc, ad-replicatie-repadmin-dcdiag, ad-gezondheidscheck-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een Active Directory-omgeving zijn vijf Flexible Single Master Operations (FSMO)-rollen verantwoordelijk voor unieke, gevoelige bewerkingen zoals wachtwoordwijzigingen en tijdsynchronisatie (PDC Emulator), het uitgeven van RID-pools (RID Master) en schemawijzigingen (Schema Master). Wanneer een domeincontroller regulier wordt uitgefaseerd, verplaats je deze rollen gecontroleerd via een **Transfer**.

Valt een FSMO-rolhouder echter definitief uit door een crash en kan deze niet meer worden opgestart, dan moet je de rollen geforceerd overnemen via een **Seize** op een gezonde domeincontroller. Een Seize is een noodprocedure: zodra rollen zoals RID Master, Schema Master of Domain Naming Master zijn geseized, mag de oorspronkelijke domeincontroller **nooit** meer online komen in het netwerk, omdat twee gelijktijdige rolhouders ernstige AD-corruptie (zoals dubbele SID's) kunnen veroorzaken.

| FSMO-rol | Scope | Impact bij uitval | Mag oude houder ooit terugkeren na Seize? |
| --- | --- | --- | --- |
| `PDCEmulator` | Domein | Direct merkbaar (tijd, GPO, wachtwoorden, NTLM) | Alleen na schone herinstallatie (metadata cleanup) |
| `RIDMaster` | Domein | Geen nieuwe objecten zodra lokale RID-pool op is | **Nee**, risico op dubbele SID's |
| `InfrastructureMaster` | Domein | Vertraagde cross-domain groepsverwijzingen | Alleen na schone herinstallatie |
| `DomainNamingMaster` | Forest | Geen domeinen of partities toevoegen/verwijderen | **Nee**, risico op forest-inconsistentie |
| `SchemaMaster` | Forest | Geen AD-schema-uitbreidingen mogelijk | **Nee**, risico op schemacorruptie |

Kies bij voorkeur een domeincontroller in dezelfde AD-site die het meest recent met de uitgevallen rolhouder heeft gerepliceerd als nieuwe rolhouder.

## Stappenplan

Controleer eerst welke domeincontrollers momenteel als FSMO-rolhouder staan geregistreerd en bevestig dat de uitgevallen server (`SRV-DC01`) daadwerkelijk definitief onbereikbaar is.

```cmd safe
netdom query fsmo
```

```powershell safe
Import-Module ActiveDirectory
Get-ADDomain | Select-Object PDCEmulator, RIDMaster, InfrastructureMaster
Get-ADForest | Select-Object SchemaMaster, DomainNamingMaster
```

**Methode 1 (PowerShell — aanbevolen):** Voer op de gezonde doel-DC (`SRV-DC02`) de cmdlet `Move-ADDirectoryServerOperationMasterRole` uit met de parameter `-Force`. De cmdlet probeert eerst een nette transfer en schakelt door `-Force` automatisch over naar een **Seize** wanneer de oude houder niet bereikbaar is.

```powershell danger admin
# Domein- en forest-FSMO-rollen geforceerd overnemen naar SRV-DC02
Move-ADDirectoryServerOperationMasterRole -Identity "SRV-DC02.contoso.local" `
    -OperationMasterRole PDCEmulator, RIDMaster, InfrastructureMaster, SchemaMaster, DomainNamingMaster `
    -Force -Confirm:$false
```

**Methode 2 (Klassiek via `ntdsutil`):** Als PowerShell ADWS niet beschikbaar is of je liever `ntdsutil` gebruikt, neem je de rollen interactief over in een verhoogde opdrachtprompt op `SRV-DC02`.

```cmd danger admin
ntdsutil
roles
connections
connect to server SRV-DC02.contoso.local
quit
seize pdc
seize rid master
seize infrastructure master
seize naming master
seize schema master
quit
quit
```

Voer direct na het seizen een **metadata cleanup** uit voor de uitgevallen domeincontroller (`SRV-DC01`) zodat het hele domein weet dat de oude server definitief is verwijderd.

## Voorbeeld

Onderstaande uitvoer toont het geforceerd overnemen van de FSMO-rollen op `SRV-DC02.contoso.local` met `ntdsutil` en de directe controle met `netdom query fsmo`.

```text output
fsmo maintenance: seize pdc
Attempting safe transfer of PDC FSMO before seizure.
ldap_modify_sW error 0x34(52 (Unavailable).
Ldap extended error message is 000020AF: SvcErr: DSID-03210F2E, problem 5002 (UNAVAILABLE)
Transfer of PDC FSMO failed, proceeding with seizure ...
Server "SRV-DC02.contoso.local" knows about 5 roles
Schema - CN=NTDS Settings,CN=SRV-DC01,CN=Servers,CN=Default-First-Site-Name,CN=Sites,CN=Configuration,DC=contoso,DC=local
Naming Master - CN=NTDS Settings,CN=SRV-DC01,CN=Servers,CN=Default-First-Site-Name,CN=Sites,CN=Configuration,DC=contoso,DC=local
PDC - CN=NTDS Settings,CN=SRV-DC02,CN=Servers,CN=Default-First-Site-Name,CN=Sites,CN=Configuration,DC=contoso,DC=local
RID - CN=NTDS Settings,CN=SRV-DC01,CN=Servers,CN=Default-First-Site-Name,CN=Sites,CN=Configuration,DC=contoso,DC=local
Infrastructure - CN=NTDS Settings,CN=SRV-DC01,CN=Servers,CN=Default-First-Site-Name,CN=Sites,CN=Configuration,DC=contoso,DC=local

C:\> # Na het overnemen van alle vijf rollen:
C:\> netdom query fsmo
Schema master               SRV-DC02.contoso.local
Domain naming master        SRV-DC02.contoso.local
PDC                         SRV-DC02.contoso.local
RID pool manager            SRV-DC02.contoso.local
Infrastructure master       SRV-DC02.contoso.local
The command completed successfully.
```

## Veelvoorkomende fouten

- **Seizen bij een tijdelijke netwerkstoring:** Voer nooit een Seize uit als de oorspronkelijke DC alleen tijdelijk herstart of onbereikbaar is door een switchstoring. Zodra die server terugkomt, ontstaan er conflicterende rolhouders.
- **Vergeten metadata cleanup uit te voeren na de Seize:** Zolang de oude DC nog in AD staat, blijven replicatiepartners foutmeldingen genereren en probeert het netwerk verbinding te maken met een dode server.
- **Ontbrekende `Schema Admins`- of `Enterprise Admins`-rechten:** Voor het seizen van de Schema Master moet je account lid zijn van `Schema Admins`; voor de Domain Naming Master is `Enterprise Admins` vereist.
- **Tijdsynchronisatie op de nieuwe PDC Emulator vergeten:** Controleer na het overnemen van de PDC Emulator-rol of de nieuwe houder correct synchroniseert met een externe NTP-bron (`w32tm /query /configuration`), zodat tijdafwijking in het domein wordt voorkomen.

## Controle achteraf

Verifieer op alle overgebleven domeincontrollers dat elke server de nieuwe FSMO-rolhouder kent en dat de rolhouder-test slaagt.

```cmd safe
netdom query fsmo
dcdiag /test:knowsofroleholders /test:fsmocheck
```

Controleer in de uitvoer dat alle vijf rollen naar `SRV-DC02.contoso.local` wijzen en dat zowel `KnowsOfRoleHolders` als `FsmoCheck` eindigen met `passed test`.
---
id: wsrv-ad-adws-powershell-poort-9389
title: Active Directory Web Services (ADWS) op poort 9389 controleren en fouten bij AD-cmdlets oplossen
category: windows-server
subcategory: Active Directory
description: Diagnoseer en herstel fouten bij Active Directory PowerShell-cmdlets en ADAC door de ADWS-service, TCP-poort 9389 en firewalls te controleren.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory]
tags: [adws, poort 9389, active directory web services, powershell, adac, troubleshooting, firewall, event id 1202]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-gezondheidscheck-procedure, ad-replicatie-repadmin-dcdiag, wsrv-ad-kerberos-token-bloat-maxtokensize, kerberos-ntlm-authenticatie-klist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Active Directory Web Services (ADWS) is een Windows-service op elke domeincontroller die via **TCP-poort 9389** een webservice-interface aanbiedt voor Active Directory. Zowel de PowerShell-module `ActiveDirectory` (cmdlets zoals `Get-ADUser` en `Get-ADComputer`) als het Active Directory Administrative Center (ADAC) zijn volledig afhankelijk van ADWS.

Klassieke beheertools zoals Active Directory Users and Computers (`dsa.msc`) communiceren rechtstreeks via LDAP (poort 389/636). Hierdoor ontstaat in de praktijk vaak een verwarrende situatie: `dsa.msc` werkt prima, maar PowerShell-scripts falen met de foutmelding *"Unable to contact the server. This may be because this server does not exist, it is currently down, or it does not have the Active Directory Web Services running."* Door gericht de service, poort 9389, firewallregels en het ADWS-logboek te controleren, los je deze storing snel op.

| Controlepunt | Gebruikte poort / locatie | Verwachte gezonde status | Typische foutoorzaak |
| --- | --- | --- | --- |
| Windows-service `ADWS` | Domeincontroller | `Running` (`Automatic`) | Service gecrasht of handmatig gestopt |
| Luisterende poort | TCP `9389` op DC | `Listen` door `Microsoft.ActiveDirectory.WebServices.exe` | Poortconflict of service niet gestart |
| Netwerk- en Windows Firewall | Beheerwerkstation -> DC TCP `9389` | `TcpTestSucceeded : True` | Firewall tussen beheer-VLAN en DC's blokkeert 9389 |
| ADWS-logboek | `Active Directory Web Services` | Event ID `1202` (service klaar) | Event ID `1400` of beschadigd `.config`-bestand |

Daarnaast hanteert ADWS standaard limieten (zoals `MaxGroupOrMemberEntries = 5000` in `Microsoft.ActiveDirectory.WebServices.exe.config`), waardoor query's op extreem grote groepen een `ADServerDownException` of timeout kunnen veroorzaken.

## Stappenplan

Test eerst vanaf het beheerwerkstation of TCP-poort 9389 op de beoogde domeincontroller bereikbaar is en welke domeincontroller PowerShell probeert te benaderen.

```powershell safe
# Bereikbaarheid van TCP-poort 9389 testen vanaf het beheerwerkstation
Test-NetConnection -ComputerName "SRV-DC01.contoso.local" -Port 9389

# Testen of een andere DC wel reageert op ADWS
Get-ADDomain -Server "SRV-DC02.contoso.local" | Select-Object DNSRoot, PDCEmulator
```

Controleer vervolgens op de domeincontroller zelf (`SRV-DC01`) de status van de `ADWS`-service, de luisterende TCP-poort, de Windows Firewall-regel en recente gebeurtenissen in het ADWS-logboek.

```powershell safe
# Status van ADWS-service en opstarttype op de DC
Get-Service -Name "ADWS" | Select-Object Name, Status, StartType

# Controleren of ADWS daadwerkelijk luistert op TCP 9389
Get-NetTCPConnection -LocalPort 9389 -State Listen -ErrorAction SilentlyContinue |
    Select-Object LocalAddress, LocalPort, State, OwningProcess

# Firewallregel voor ADWS op de DC controleren
Get-NetFirewallRule -DisplayName "*Active Directory Web Services*" |
    Select-Object DisplayName, Enabled, Direction, Action

# Laatste 10 gebeurtenissen uit het ADWS-logboek lezen
Get-WinEvent -LogName "Active Directory Web Services" -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Als de service is gestopt of niet reageert, herstart je de `ADWS`-service op de domeincontroller (dit onderbreekt geen reguliere LDAP- of Kerberos-aanmeldingen). Indien de Windows Firewall-regel voor ADWS is uitgeschakeld, schakel je deze weer in.

```powershell change admin
# ADWS-service starten of herstarten op de domeincontroller
Restart-Service -Name "ADWS" -Force

# Zorgen dat het opstarttype op Automatic staat
Set-Service -Name "ADWS" -StartupType Automatic

# Inkomende firewallregel voor ADWS inschakelen indien uitgeschakeld
Enable-NetFirewallRule -DisplayName "*Active Directory Web Services*"
```

## Voorbeeld

Onderstaande uitvoer toont een geslaagde netwerktest vanaf een beheerwerkstation en de service- en logboekcontrole op `SRV-DC01.contoso.local` na het herstarten van `ADWS`.

```text output
PS C:\> Test-NetConnection -ComputerName "SRV-DC01.contoso.local" -Port 9389

ComputerName     : SRV-DC01.contoso.local
RemoteAddress    : 10.10.1.10
RemotePort       : 9389
InterfaceAlias   : Ethernet0
SourceAddress    : 10.10.20.45
TcpTestSucceeded : True

PS C:\> Get-Service -Name "ADWS"

Status   Name               DisplayName
------   ----               -----------
Running  ADWS               Active Directory Web Services

PS C:\> Get-WinEvent -LogName "Active Directory Web Services" -MaxEvents 2 | Format-Table TimeCreated, Id, Message -Wrap

TimeCreated           Id Message
-----------           -- -------
9-12-2026 11:05:14  1202 This computer is now hosting the specified directory instance, but Active Directory Web Services could not service it. Active Directory Web Services will retry this operation periodically.
9-12-2026 11:05:18  1000 Active Directory Web Services has started.
```

## Veelvoorkomende fouten

- **Alleen LDAP (389/636) geopend op de netwerkfirewall:** In gesegmenteerde netwerken openen beheerders vaak wel LDAP en Kerberos tussen een beheer-VLAN en de domeincontrollers, maar vergeten ze TCP-poort `9389`. `dsa.msc` werkt dan wel, maar PowerShell AD-cmdlets falen direct.
- **Timeout bij groepen met meer dan 5000 leden:** `Get-ADGroupMember` stuit op de standaard ADWS-limiet (`MaxGroupOrMemberEntries = 5000`). Gebruik in dat geval `(Get-ADGroup -Identity "GroteGroep" -Properties Members).Members` of verhoog de waarde voorzichtig in `%SystemRoot%\ADWS\Microsoft.ActiveDirectory.WebServices.exe.config`.
- **Syntaxfout in `Microsoft.ActiveDirectory.WebServices.exe.config`:** Na een handmatige XML-aanpassing in het configuratiebestand start de `ADWS`-service niet meer op (zichtbaar als Event ID `1400`). Herstel het configuratiebestand vanuit een back-up.
- **Geen lokale ADWS-verbinding bij een niet-domeinlid of verkeerde DNS:** Wanneer het beheerwerkstation geen DNS SRV-records voor het domein kan opzoeken, kan de AD-module geen DC vinden. Geef dan expliciet `-Server "SRV-DC01.contoso.local"` mee om DNS-problemen uit te sluiten.

## Controle achteraf

Voer vanaf het beheerwerkstation een read-only AD-cmdlet uit tegen de gecontroleerde domeincontroller om te bevestigen dat ADWS volledig functioneert.

```powershell safe
Import-Module ActiveDirectory
Get-ADDomainController -Identity "SRV-DC01.contoso.local" |
    Select-Object HostName, Site, OperatingSystem, IsGlobalCatalog
```

Controleer dat de cmdlet zonder foutmeldingen binnen enkele seconden resultaat retourneert en dat in het `Active Directory Web Services`-logboek geen nieuwe foutmeldingen meer verschijnen.
---
id: wsrv-ad-domain-rename-rendom-risicos
title: Active Directory-domein hernoemen met rendom.exe: vereisten, beperkingen en alternatieven
category: windows-server
subcategory: Active Directory
description: Begrijp de strikte beperkingen en risico's van domeinhernoeming met rendom.exe en kies veilige alternatieven zoals een UPN-suffix.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, DNS]
tags: [rendom, domain rename, active directory, upn suffix, admt, exchange, dns, forest-beheer]
wp: [B1-K2-W1, P2-K1-W2]
related: [ad-trusts-forest-domein-concept-beheer, wsrv-ad-sid-history-migratie-opschonen, ad-gezondheidscheck-procedure, ad-systemstate-backup-authoritative-restore]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een fusie, overname of naamswijziging ontstaat vaak de wens om een bestaand Active Directory-domein (bijvoorbeeld `oudbedrijf.local`) te hernoemen naar een nieuwe naam. Hoewel Windows Server het hulpprogramma `rendom.exe` (in combinatie met `gpfixup.exe`) meelevert om de DNS- en NetBIOS-naam van een domein te wijzigen, is een domeinhernoeming een uiterst risicovolle operatie die in moderne bedrijfsomgevingen vrijwel altijd wordt afgeraden.

Microsoft ondersteunt `rendom.exe` namelijk **niet** zodra Microsoft Exchange Server in het forest aanwezig is (of ooit is geweest met achtergebleven schema-uitbreidingen). Ook Enterprise CA's (AD CS), Microsoft Entra Connect, AD FS, SharePoint en Configuration Manager raken zwaar ontregeld of moeten volledig opnieuw worden ingericht. In verreweg de meeste praktijkgevallen is het toevoegen van een **alternatief UPN-suffix** of een gecontroleerde side-by-side migratie naar een nieuw forest een veel veiligere keuze.

| Scenario / Behoefte | Aanbevolen aanpak | Risico & Downtime | Ondersteuning met Exchange / Entra ID |
| --- | --- | --- | --- |
| Nieuwe inlognaam en e-maildomein voor gebruikers | Alternatief UPN-suffix toevoegen | Zeer laag / geen downtime | Volledig ondersteund |
| Volledig schone nieuwe domeinnaam bij fusie | Side-by-side migratie naar nieuw AD-forest | Gemiddeld / gefaseerd | Volledig ondersteund |
| Bestaand simpel lab- of klein domein hernoemen | `rendom.exe` + `gpfixup.exe` | Zeer hoog / alle DC's herstarten | **Niet ondersteund** met Exchange |

Gebruik `rendom.exe` uitsluitend wanneer vooraf is bewezen dat geen enkele niet-ondersteunde applicatie in het forest aanwezig is, alle domeincontrollers op minimaal Windows Server 2003+ forest functional level draaien en er volledige, geteste System State-back-ups van elke domeincontroller klaarliggen.

## Stappenplan

Controleer eerst met PowerShell of het forest überhaupt vrij is van grote blokkades zoals Exchange-objecten in de Configuration-partitie of een Enterprise CA, en bekijk de huidige UPN-suffixen.

```powershell safe
Import-Module ActiveDirectory

# Forest- en domeininformatie plus huidige UPN-suffixen controleren
$forest = Get-ADForest
$forest | Select-Object Name, ForestMode, UPNSuffixes, Domains

# Controleren of er Exchange-objecten in de Configuration-partitie staan (blokkade voor rendom!)
$configNC = (Get-ADRootDSE).configurationNamingContext
Get-ADObject -SearchBase "CN=Services,$configNC" -LDAPFilter "(objectClass=msExchOrganizationContainer)" -ErrorAction SilentlyContinue |
    Select-Object Name, DistinguishedName

# Controleren of er een Enterprise Certification Authority (AD CS) aanwezig is
Get-ADObject -SearchBase "CN=Enrollment Services,CN=Public Key Services,CN=Services,$configNC" -Filter * -ErrorAction SilentlyContinue |
    Select-Object Name, DistinguishedName
```

**Veilig alternatief (aanbevolen in 90% van de gevallen):** Voeg een nieuw publiek UPN-suffix toe aan het forest en werk de `UserPrincipalName` van een testgebruiker bij. Gebruikers loggen daarna in met `naam@nieuwbedrijf.nl` zonder het onderliggende AD-domein te hoeven aanpassen.

```powershell change admin
# Nieuw alternatief UPN-suffix toevoegen aan het AD-forest
Set-ADForest -Identity "contoso.local" -UPNSuffixes @{ Add = "nieuwbedrijf.nl" }

# UPN van een testgebruiker aanpassen naar het nieuwe suffix
Set-ADUser -Identity "j.jansen" -UserPrincipalName "j.jansen@nieuwbedrijf.nl"
```

**Overzicht van het `rendom.exe`-traject (alleen voor eenvoudige omgevingen zonder Exchange/CA):** Een domeinhernoeming wordt altijd uitgevoerd vanaf een aparte domein-lidserver (Control Station, **geen** domeincontroller) nadat de nieuwe DNS-zone is aangemaakt en gerepliceerd. De vaste volgorde van commando's is:

```cmd danger admin
REM Uitvoeren op een Control Station (member server) na volledige back-up en aanmaken nieuwe DNS-zone:
REM 1. Huidige foreststructuur ophalen naar Domainlist.xml en dit bestand bewerken:
rendom /list

REM 2. Gewijzigde structuur controleren en uploaden naar AD:
rendom /showforest
rendom /upload

REM 3. Alle DC's voorbereiden en daarna de hernoeming uitvoeren (alle DC's herstarten!):
rendom /prepare
rendom /execute

REM 4. Na 2x herstarten van lidcomputers: GPO-verwijzingen herstellen en afronden:
gpfixup /olddns:contoso.local /newdns:nieuwbedrijf.local /oldnb:CONTOSO /newnb:NIEUWBEDRIJF
rendom /clean
rendom /end
```

## Voorbeeld

Onderstaande uitvoer toont de voorcontrole op `SRV-DC01.contoso.local`, waarbij een Exchange-container wordt aangetroffen (waardoor `rendom.exe` direct afvalt) en succesvol een alternatief UPN-suffix wordt toegevoegd.

```text output
PS C:\> Get-ADObject -SearchBase "CN=Services,CN=Configuration,DC=contoso,DC=local" -LDAPFilter "(objectClass=msExchOrganizationContainer)"

Name              DistinguishedName
----              -----------------
Contoso Exchange  CN=Contoso Exchange,CN=Microsoft Exchange,CN=Services,CN=Configuration,DC=contoso,DC=local

PS C:\> # Omdat Exchange aanwezig is: veilig alternatief via UPN-suffix toegepast
PS C:\> Get-ADForest | Select-Object Name, UPNSuffixes

Name          UPNSuffixes
----          -----------
contoso.local {nieuwbedrijf.nl}
```

## Veelvoorkomende fouten

- **`rendom.exe` uitvoeren terwijl Exchange ooit geïnstalleerd is geweest:** Zelfs na het deïnstalleren van Exchange blijven schema-uitbreidingen en configuratieobjecten achter, waardoor `rendom` niet ondersteund is en onvoorspelbare fouten veroorzaakt.
- **Vergeten de nieuwe DNS-zone vooraf aan te maken:** Als de nieuwe forward lookup zone vóór `rendom /prepare` niet aanwezig en gerepliceerd is op alle DNS-servers, faalt de voorbereidingsfase of raken domeincontrollers elkaar kwijt tijdens `/execute`.
- **Vergeten `gpfixup.exe` uit te voeren na de hernoeming:** Zonder `gpfixup` verwijzen bestaande GPO's en SYSVOL-paden nog naar de oude domeinnaam, waardoor Group Policy niet meer werkt.
- **Control Station op een domeincontroller draaien:** Microsoft schrijft voor om `rendom.exe` vanaf een member server (Control Station) te draaien, omdat domeincontrollers tijdens `rendom /execute` automatisch opnieuw opstarten.

## Controle achteraf

Controleer bij het veilige UPN-alternatief of het nieuwe suffix zichtbaar is in het forest en correct is toegepast op de testgebruiker.

```powershell safe
Get-ADForest | Select-Object Name, UPNSuffixes
Get-ADUser -Identity "j.jansen" -Properties UserPrincipalName | Select-Object SamAccountName, UserPrincipalName
```

Controleer in de uitvoer dat `nieuwbedrijf.nl` in `UPNSuffixes` staat en test of de gebruiker met `j.jansen@nieuwbedrijf.nl` succesvol kan aanmelden op een domeinwerkstation.
---
id: wsrv-ad-password-filters-smart-lockout
title: Entra Password Protection on-premises proxy en DC-agent inrichten voor zwakke wachtwoorden
category: windows-server
subcategory: Active Directory
description: Richt Microsoft Entra Password Protection voor on-premises Active Directory in met de Proxy Service en DC Agent om zwakke wachtwoorden te blokkeren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Microsoft Entra ID]
tags: [entra password protection, password filter, wachtwoordbeleid, dc-agent, proxy service, active directory, audit mode, ad-beveiliging]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-ad-fine-grained-lockout-audit, ad-gezondheidscheck-procedure, ad-replicatie-repadmin-dcdiag, wsrv-ad-krbtgt-wachtwoord-dubbel-resetten]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het standaard wachtwoordcomplexiteitsbeleid van Active Directory controleert alleen op tekenklassen (hoofdletters, kleine letters, cijfers en symbolen), maar staat voorspelbare wachtwoorden zoals `Welkom2026!` of `Zomer2026!` gewoon toe. Met **Microsoft Entra Password Protection voor Windows Server Active Directory** breid je de wereldwijde én bedrijfsspecifieke lijst met verboden wachtwoorden uit Entra ID uit naar je on-premises domeincontrollers.

De architectuur bestaat uit twee componenten die samenwerken met een eigen Windows Password Filter DLL. De **Proxy Service** draait op een of twee domein-lidservers (nooit op een domeincontroller) met uitgaande HTTPS-toegang (poort 443) naar Microsoft Entra ID en haalt het beleid op. De **DC Agent** wordt op elke beschrijfbare domeincontroller geïnstalleerd, registreert een LSA-wachtwoordfilter en valideert elke wachtwoordwijziging of -reset tegen het opgehaalde beleid.

| Component | Installatielocatie | Windows-service | Herstart vereist | Netwerkvereiste |
| --- | --- | --- | --- | --- |
| Proxy Service | 1 of 2 member servers (hoge beschikbaarheid) | `AzureADPasswordProtectionProxy` | Nee | Uitgaand TCP `443` naar Entra ID + RPC/LDAP naar DC's |
| DC Agent | Elke beschrijfbare domeincontroller | `AzureADPasswordProtectionDCAgent` | **Ja** (laadt LSA DLL) | Intern naar Proxy Service (geen internet nodig op DC's) |
| Entra-beleid (Audit / Enforced) | Microsoft Entra admin center | Cloudbeleid (gesynchroniseerd via Proxy) | Nee | Minimale licentie: Entra ID P1 of P2 |

Begin na installatie altijd in **Audit mode** (in te stellen in het Microsoft Entra admin center onder *Protection > Authentication methods > Password protection*). Zo zie je eerst in de logboeken welke wachtwoorden geblokkeerd zouden worden voordat je overschakelt naar **Enforced mode**.

## Stappenplan

Controleer eerst op de beoogde Proxy-member server (`SRV-APP01`) of de uitgaande HTTPS-verbinding naar Microsoft Entra ID werkt en installeer daarna de officiële MSI-pakketten van Microsoft (*AzureADPasswordProtectionProxySetup.exe* op de member server en *AzureADPasswordProtectionDCAgentSetup.exe* op alle beschrijfbare DC's, gevolgd door een herstart van elke DC).

```powershell safe
# Uitgaande HTTPS-verbinding controleren vanaf de Proxy-server (member server)
Test-NetConnection -ComputerName "login.microsoftonline.com" -Port 443
```

Registreer na installatie van de Proxy Service zowel de Proxy-server als het Active Directory-forest eenmalig bij Microsoft Entra ID vanaf de Proxy-server. Gebruik een beheerdersaccount met Global Administrator-rechten in Entra ID en Enterprise Admin-rechten in AD.

```powershell change admin
Import-Module AzureADPasswordProtection

# 1. Proxy-server registreren bij Microsoft Entra ID (opent aanmeldscherm voor Entra-beheerder)
Register-AzureADPasswordProtectionProxy -AccountUpn "beheerder@contoso.com"

# 2. Active Directory-forest registreren bij Microsoft Entra ID
Register-AzureADPasswordProtectionForest -AccountUpn "beheerder@contoso.com"
```

Controleer vervolgens op een domeincontroller (`SRV-DC01`) na de vereiste herstart of de DC Agent-service draait en of de password filter DLL correct in het LSA-register is geregistreerd.

```powershell safe
# Service en LSA Notification Package op de domeincontroller controleren
Get-Service -Name "AzureADPasswordProtectionDCAgent"
(Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "Notification Packages")."Notification Packages"
```

## Voorbeeld

Onderstaande uitvoer toont de gezondheids- en configuratiecontrole vanaf Proxy-server `SRV-APP01` en de samenvatting van het wachtwoordfilter in Audit mode.

```text output
PS C:\> Test-AzureADPasswordProtectionProxyHealth -VerifySiteHealth

Name                           Status     Detail
----                           ------     ------
ProxyServiceRunning            Passed     AzureADPasswordProtectionProxy is running
ProxyRegistered                Passed     Proxy is registered in tenant contoso.com
ForestRegistered               Passed     Forest contoso.local is registered
CloudConnectivity              Passed     Successfully downloaded policy from Entra ID

PS C:\> Get-AzureADPasswordProtectionSummaryReport

DCName                  : SRV-DC01.contoso.local
TotalPasswordsValidated : 148
TotalPasswordsRejected  : 0
TotalPasswordsAuditFail : 19
Mode                    : Audit
```

## Veelvoorkomende fouten

- **Proxy Service op een domeincontroller installeren:** Microsoft ondersteunt het installeren van de Proxy Service op een DC niet, omdat domeincontrollers geen directe uitgaande internettoegang horen te hebben. Gebruik altijd een aparte member server.
- **DC Agent niet op alle beschrijfbare domeincontrollers geïnstalleerd:** Een wachtwoordwijziging wordt alleen gecontroleerd door de DC die de aanvraag verwerkt. Als één DC de agent mist, kunnen gebruikers via die DC alsnog zwakke wachtwoorden instellen.
- **Vergeten de domeincontroller te herstarten na installatie van de DC Agent:** LSA laadt nieuwe wachtwoordfilter-DLL's (`AzureADPasswordProtectionDCAgent.dll`) uitsluitend tijdens het opstarten. Zonder herstart blijft het filter inactief.
- **Direct in Enforced mode starten zonder communicatie:** Gebruikers die een verboden wachtwoord kiezen zien in Windows alleen de standaardmelding dat het wachtwoord niet aan de complexiteitseisen voldoet. Start altijd in Audit mode en informeer de helpdesk vooraf.

## Controle achteraf

Draai vanaf de Proxy-server de ingebouwde gezondheidstests voor zowel de Proxy als de DC Agents en controleer de gebeurtenissen in het DC Agent-logboek.

```powershell safe
Import-Module AzureADPasswordProtection
Test-AzureADPasswordProtectionProxyHealth
Test-AzureADPasswordProtectionDCAgentHealth
Get-AzureADPasswordProtectionSummaryReport
```

```powershell safe
# Op een domeincontroller: recente audit- of blokkeeracties bekijken (10025 = Audit, 10014 = Enforced)
Get-WinEvent -LogName "Microsoft-AzureADPasswordProtection-DCAgent/Admin" -MaxEvents 15 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer dat alle gezondheidstests `Passed` teruggeven, elke beschrijfbare domeincontroller in het overzicht staat en testwachtwoorden in Audit mode netjes worden gelogd met Event ID `10025`.
