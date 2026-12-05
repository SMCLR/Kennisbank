---
id: rdp-hardening-nla-beheerders-checklist
title: RDP verharden - NLA, toegang, firewall en logging als checklist
category: security
subcategory: Windows, AD en identiteit
description: Praktische checklist om Remote Desktop op Windows-clients en -servers te beperken, NLA af te dwingen, de firewall te versmallen en misbruik terug te vinden in de logs.
kind: reference
platform: Windows 10/11, Windows Server 2016+
version: Registerwaarden en groepsbeleidsnamen gelden voor Windows 10/11 en Server 2016-2022; menutekst verschilt per taal
difficulty: gemiddeld
tech: [Windows, RDP, NLA, Groepsbeleid, PowerShell]
tags: [rdp, remote desktop, nla, network level authentication, 3389, hardening, verharden, remote desktop users, firewall, rd gateway, vpn, brute force, fDenyTSConnections, UserAuthentication, SecurityLayer, rdp beveiligen, rdp security]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W1]
related: [windows-rdp-nla-verbinding, remote-desktop-rdp-problemen-diagnosepad, windows-firewall-regels, windows-security-event-ids-4624-4625, windows-server-rds-sessies-beheren, inlogaanvallen-brute-force-spraying-herkennen]
rights: Lezen kan als gewone gebruiker; registerwijzigingen en firewallregels vragen een verhoogde sessie of groepsbeleid
status: official
errorcodes: []
source: Microsoft Learn - Remote Desktop Services (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/welcome-to-rds | official | 2026-12-01
source: Microsoft Learn - Windows security (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/ | general | 2026-12-01
---
## Doel

Remote Desktop (RDP) is voor beheerders onmisbaar en voor aanvallers een populaire ingang. Dit artikel is een **verhardingschecklist**: wie mag verbinden, vanaf waar, met welke authenticatie en hoe zie je misbruik. Het diagnosepad voor een verbinding die niet lukt staat in `windows-rdp-nla-verbinding`.

## Wanneer gebruik je dit?

- Je zet RDP aan op een server of beheerwerkplek en wilt het meteen veilig inrichten.
- Een audit of scorecard meldt "RDP open voor het hele netwerk" of "NLA uit".
- Je wilt controleren of een machine van buiten bereikbaar is op poort 3389.

## De checklist

| Maatregel | Waarom | Waar instellen |
| --- | --- | --- |
| NLA verplicht | Gebruiker authenticeert voordat er een sessie (inlogscherm) wordt opgebouwd; minder aanvalsoppervlak en minder belasting bij brute force | Groepsbeleid of register |
| Alleen nodige gebruikers in Remote Desktop Users | Least privilege; beheerders mogen standaard al verbinden | Lokale groep of beperkte groepen via GPO |
| Firewallregel beperken tot beheernetwerk | Niet het hele LAN of internet | Windows Firewall, remote address |
| Nooit direct aan het internet | 3389 wordt continu gescand | VPN of RD Gateway ervoor |
| MFA op de toegangslaag | Wachtwoord alleen is te zwak | VPN, RD Gateway of Conditional Access |
| Account lockout actief | Remt wachtwoord raden | Domeinbeleid (zie `ad-account-lockout-diagnose`) |
| Logging aan | Zonder 4624/4625 geen onderzoek | Auditbeleid (zie `windows-auditbeleid-auditpol-4688`) |
| Sessietime-outs voor inactieve sessies | Open sessies zijn een risico | GPO Session Time Limits |

> [!INFO] Het wijzigen van poort 3389 is geen beveiliging: een poortscan vindt de nieuwe poort direct. Het maakt wel de ruis in de logs kleiner, maar vervangt geen van bovenstaande maatregelen.

## Commando's

Controleren of RDP aan staat (0 betekent: verbindingen toegestaan) en of NLA verplicht is (1 betekent: NLA vereist).

```powershell safe
$ts  = 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server'
$tcp = "$ts\WinStations\RDP-Tcp"
[pscustomobject]@{
  RdpToegestaan = (Get-ItemProperty $ts).fDenyTSConnections -eq 0
  NlaVerplicht  = (Get-ItemProperty $tcp).UserAuthentication
  SecurityLayer = (Get-ItemProperty $tcp).SecurityLayer
}
```

NLA verplicht stellen op deze ene machine. In een domein is groepsbeleid de betere plek, anders draait een volgende beleidsverversing het terug.

```powershell change admin
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -Name UserAuthentication -Value 1
```

Wie mag verbinden, via de lokale groep (op een Engelstalige Windows heet die `Remote Desktop Users`):

```powershell safe
Get-LocalGroupMember -Group 'Remote Desktop Users'
```

De ingebouwde firewallregels voor Remote Desktop bekijken. De weergavegroep heet op een Nederlandstalige Windows anders; zoek dan eerst op `Get-NetFirewallRule | Where-Object DisplayName -like '*Desktop*'`.

```powershell safe
Get-NetFirewallRule -DisplayGroup 'Remote Desktop' |
  Get-NetFirewallAddressFilter |
  Select-Object InstanceID, RemoteAddress
```

De regels beperken tot het beheernetwerk (voorbeeld: `10.10.50.0/24`). Dit wijzigt het firewallgedrag direct; test vanaf een tweede sessie.

```powershell change admin
Set-NetFirewallRule -DisplayGroup 'Remote Desktop' -RemoteAddress 10.10.50.0/24
```

Welke machines luisteren op 3389? Alleen lezen, op de machine zelf:

```powershell safe
Get-NetTCPConnection -LocalPort 3389 -State Listen
```

## Groepsbeleid-instellingen

Onder Computer Configuration > Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Security staan onder meer:

- **Require user authentication for remote connections by using Network Level Authentication** (Enabled).
- **Require use of specific security layer for remote (RDP) connections** (kies SSL/TLS in plaats van het oude RDP-beveiligingslaagje).
- **Set client connection encryption level** (High Level).

Onder Computer Configuration > Windows Settings > Security Settings > Local Policies > User Rights Assignment bepaalt **Allow log on through Remote Desktop Services** wie mag verbinden, en **Deny log on through Remote Desktop Services** wie expliciet niet.

## Voorbeeld

Een beheerwerkplek `PAW-01` mag alleen vanaf het beheersubnet `10.10.50.0/24` bereikbaar zijn.

1. Controleer de huidige regels met het firewallcommando hierboven.
2. Beperk `RemoteAddress` tot `10.10.50.0/24`.
3. Test vanaf een server in dat subnet: verbinding lukt.
4. Test vanaf een laptop in `10.10.20.0/24`: verbinding time-out.

## Veelvoorkomende fouten

- **NLA aan gezet en nu kan niemand meer verbinden.** Een oude client of een machine zonder domeincontact kan geen NLA doen. Los het op met een up-to-date client en domeinverbinding in plaats van NLA uit te zetten.
- **Firewall beperkt, maar regels uit meerdere profielen.** Controleer ook of een Public- of Private-profielregel nog open staat (zie `windows-firewall-profielen-netwerkcategorie`).
- **Iedereen staat in Remote Desktop Users via een geneste groep.** Controleer ook geneste groepen, niet alleen directe leden.
- **GPO wordt overschreven door een lokale wijziging.** Controleer met `gpresult /r` welke beleidsregel wint.

## Controle achteraf

1. Registerwaarden en firewallregels opnieuw uitlezen en vergelijken met de checklist.
2. Poortcontrole van buiten het beheernetwerk: de verbinding mag niet slagen.
3. Zoek in het Security-log naar `4624` en `4625` met een RDP-bron (zie `windows-security-event-ids-4624-4625`).

## Waarschuwingen

> [!WAARSCHUWING] Test een firewallbeperking altijd terwijl je nog een tweede toegangsmogelijkheid hebt (console of hypervisor). Een verkeerd subnet sluit je buiten.
> [!VERIFIEER] Of een mislukte NLA-aanmelding in het log als logon type 3 of 10 verschijnt, verschilt per situatie; controleer dit op je eigen omgeving voordat je detectieregels erop baseert.

---
id: rdp-restricted-admin-remote-credential-guard
title: RDP-beheer zonder wachtwoord op de doelserver - Restricted Admin en Remote Credential Guard
category: security
subcategory: Windows, AD en identiteit
description: Verschil en gebruik van mstsc /restrictedAdmin en mstsc /remoteGuard om te voorkomen dat beheerdersreferenties op een minder vertrouwde server achterblijven.
kind: concept
platform: Windows 10/11, Windows Server 2012 R2 en nieuwer
version: Remote Credential Guard vraagt een recente Windows-versie op client en doel; controleer de documentatie voor jouw build
difficulty: gevorderd
tech: [Windows, RDP, mstsc, Credential Guard, Kerberos]
tags: [restricted admin, remote credential guard, remoteguard, restrictedadmin, mstsc, rdp, credentials, referenties, lsass, beheerdersaccount, DisableRestrictedAdmin, rdp beheer, tiering, paw]
wp: [B1-K1-W2, B1-K2-W1]
related: [rdp-hardening-nla-beheerders-checklist, windows-credential-guard-lsass-bescherming, ad-tiering-model-admin-hardening, pass-the-hash-concept-mitigaties]
rights: Clientcommando's draaien als gewone gebruiker; het inschakelen van Restricted Admin aan de doelzijde vraagt beheerrechten
status: unverified
errorcodes: []
source: Microsoft Learn - Remote Credential Guard (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/identity-protection/remote-credential-guard | unverified | 2026-12-01
---
## Doel

Bij een gewone RDP-sessie met gebruikersnaam en wachtwoord komen de referenties van de beheerder op de doelserver in het geheugen (de LSASS-sessie). Is die server gecompromitteerd, dan kunnen die referenties worden misbruikt. Twee mstsc-opties beperken dat:

- **Restricted Admin**: de beheerder meldt zich aan zonder dat referenties naar de doelserver gaan; de sessie draait op de doelserver onder de machine-identiteit voor uitgaand netwerkverkeer.
- **Remote Credential Guard**: Kerberos-aanvragen vanuit de externe sessie worden teruggestuurd naar de client, zodat referenties niet op de doelserver staan, terwijl je wel met je eigen identiteit verder kunt naar andere resources.

## Wanneer gebruik je dit?

- Beheer van servers die minder vertrouwd zijn dan de werkplek (bijvoorbeeld een migratieserver of een server met onbekende software).
- Onderdeel van een tiering- of PAW-aanpak, naast de standaardmaatregelen.

## Vergelijking

| Eigenschap | Gewoon RDP | Restricted Admin | Remote Credential Guard |
| --- | --- | --- | --- |
| Referenties op de doelserver | Ja | Nee | Nee |
| Verder verbinden met andere servers met je eigen identiteit | Ja | Nee, gebruikt machine-identiteit | Ja (Kerberos) |
| Vereist beleid op het doel | Nee | Ja, moet zijn toegestaan | Nee (client en doel moeten het ondersteunen) |
| Typische keuze | Standaard | Eenmalig beheer met zo weinig mogelijk uitstraling | Beheer met doorverbinden |

> [!LET OP] Bij Restricted Admin gebruikt de sessie de identiteit van de doelcomputer voor netwerktoegang. Daardoor kan dit juist nieuwe risico's geven (pass-the-hash richting de doelserver bij vervalste hash). Weeg dit af in je ontwerp en lees de actuele Microsoft-documentatie.

## Commando's

Verbinden met Restricted Admin-modus. Dit vraagt dat het doel dat toestaat.

```cmd safe
mstsc /v:srv-app01.contoso.local /restrictedAdmin
```

Verbinden met Remote Credential Guard:

```cmd safe
mstsc /v:srv-app01.contoso.local /remoteGuard
```

Op de doelserver controleren of Restricted Admin is geblokkeerd (de waarde `DisableRestrictedAdmin` staat in `HKLM\System\CurrentControlSet\Control\Lsa`; ontbreken of 1 betekent doorgaans uitgeschakeld, 0 ingeschakeld):

```powershell safe
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name DisableRestrictedAdmin -ErrorAction SilentlyContinue
```

Restricted Admin toestaan op een doelserver. Beleid is beter dan een losse registerwijziging.

```powershell change admin
New-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name DisableRestrictedAdmin -Value 0 -PropertyType DWord -Force
```

## Veelvoorkomende fouten

- **"Your credentials did not work" of de verbinding wordt geweigerd bij /restrictedAdmin.** Het doel heeft het niet toegestaan of het account is geen beheerder op het doel.
- **/remoteGuard werkt niet.** Client en doel moeten Kerberos kunnen gebruiken (dus verbinden op FQDN, niet op IP) en beide moeten de functie ondersteunen.
- **Verbinden op IP-adres.** Kerberos valt dan terug op NTLM; Remote Credential Guard is dan niet bruikbaar.

## Controle achteraf

1. Controleer op de doelserver met een volgende aanmelding het logon type en pakket in event `4624` (zie `windows-security-event-ids-4624-4625`).
2. Controleer of de beheeraccountnaam niet meer als actief wachtwoordobject zichtbaar is via je eigen security tooling.

## Waarschuwingen

> [!VERIFIEER] Dit artikel beschrijft het concept. Controleer de exacte registerwaarden, beleidsnamen en versie-eisen in de actuele Microsoft-documentatie voordat je dit breed uitrolt.

---
id: protected-users-groep-inzet-ad
title: De groep Protected Users - effecten, voorwaarden en veilige inzet
category: security
subcategory: Windows, AD en identiteit
description: Wat de AD-groep Protected Users afdwingt, welke accounts erin horen en welke niet, en hoe je de inzet veilig test voordat beheerders worden uitgesloten.
kind: procedure
platform: Windows Server 2012 R2 en nieuwer, Active Directory
version: Voorwaarden vragen een domein op minimaal functioneel niveau Windows Server 2012 R2 voor volledige werking
difficulty: gevorderd
tech: [Active Directory, PowerShell, Kerberos, NTLM]
tags: [protected users, beschermde gebruikers, ad groep, kerberos, ntlm uitgeschakeld, delegatie, tgt, 4 uur, cached credentials, beheeraccount, hardening, rc4, des, Add-ADGroupMember]
wp: [B1-K1-W2, B1-K2-W1]
related: [ad-tiering-model-admin-hardening, windows-credential-guard-lsass-bescherming, ad-kerberoasting-asrep-delegation-hardening, ad-adminsdholder-admincount, kerberos-ntlm-authenticatie-klist]
rights: Domeinbeheer voor het wijzigen van groepslidmaatschap
status: official
errorcodes: []
source: Microsoft Learn - Protected Users Security Group (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows-server/security/credentials-protection-and-management/protected-users-security-group | official | 2026-12-01
---
## Doel

**Protected Users** is een ingebouwde beveiligingsgroep in Active Directory. Accounts die lid zijn krijgen extra beperkingen die credentialdiefstal moeilijker maken, zonder dat je per account instellingen hoeft te doen.

## Wat de groep afdwingt (samengevat)

Voor leden die zich aanmelden op een voldoende recente Windows-versie geldt onder andere:

- Geen NTLM-authenticatie: alleen Kerberos.
- Geen zwakke Kerberos-versleuteling zoals DES of RC4 bij pre-authenticatie.
- Geen ongelimiteerde of beperkte delegatie van deze accounts.
- De levensduur van het Kerberos-TGT is beperkt (standaard 4 uur) en niet te verlengen; daarna moet de gebruiker opnieuw authenticeren.
- Geen opslag van referenties voor offline aanmelding (cached logon) en geen CredSSP- of WDigest-opslag van het wachtwoord in leesbare vorm.

> [!INFO] De exacte lijst en versievoorwaarden staan in de Microsoft-documentatie. Controleer die voor jouw functioneel niveau en Windows-versies.

## Wanneer gebruik je dit?

- Voor personele beheeraccounts (de aparte `adm-`-accounts uit een tiering-model).
- Voor accounts met hoge privileges die alleen vanaf moderne, beheerde werkplekken inloggen.

Gebruik het **niet** voor:

- Serviceaccounts en computeraccounts: die werken vaak met NTLM of een lange sessie en breken.
- Het enige break-glass-account zonder test (zie `entra-emergency-access-accounts` voor het cloudequivalent).

## Commando's

Leden bekijken:

```powershell safe
Get-ADGroupMember -Identity 'Protected Users' | Select-Object Name, SamAccountName, objectClass
```

Eén testaccount toevoegen:

```powershell change
Add-ADGroupMember -Identity 'Protected Users' -Members 'adm-jdevries'
```

Account weer verwijderen als er problemen zijn (vraagt bevestiging):

```powershell change
Remove-ADGroupMember -Identity 'Protected Users' -Members 'adm-jdevries' -Confirm:$true
```

Controleren dat een lid inderdaad Kerberos gebruikt: op de client van dat account, na een aanmelding:

```cmd safe
klist
```

## Voorbeeld uitrol

1. Maak twee nieuwe beheeraccounts aan (of kies twee bestaande testaccounts) en voeg die toe aan `Protected Users`.
2. Laat de beheerder een week alle gebruikelijke handelingen doen vanaf de beheerwerkplek.
3. Noteer fouten (aanmeldingen op oudere servers, NTLM-fallback, RDP op IP).
4. Pas bij succes de rest van de beheeraccounts toe. Houd de beheerdersgroep klein.

## Veelvoorkomende fouten

- **Aanmelden op IP-adres of een oudere server mislukt.** Zonder Kerberos kan het account niet meer terugvallen op NTLM.
- **Gebruiker moet elke paar uur opnieuw inloggen.** Dat is de TGT-limiet.
- **Een applicatie met een serviceaccount in de groep stopt.** Haal serviceaccounts er direct uit en gebruik gMSA (zie `ad-gmsa-gebruik-beheren`).
- **Groep lijkt niet te werken.** Controleer het functioneel niveau en of de client een ondersteunde Windows-versie heeft.

## Controle achteraf

1. `Get-ADGroupMember 'Protected Users'` toont alleen de bedoelde accounts.
2. Het Security-log op een domeincontroller toont voor die accounts alleen Kerberos-gebeurtenissen (4768/4769) en geen NTLM-validaties (4776).

## Waarschuwingen

> [!WAARSCHUWING] Zet nooit alle beheerdersaccounts in één keer in de groep zonder rollbackplan en een tweede toegangsroute. Een misgelopen aanmelding kan beheer op een server blokkeren.

---
id: print-spooler-hardening-servers-dc
title: Print Spooler beperken op servers en domeincontrollers
category: security
subcategory: Windows, AD en identiteit
description: Beslissen en uitvoeren wanneer de Print Spooler-service op servers en domeincontrollers kan worden uitgezet, met controle van afhankelijkheden en Point and Print-instellingen.
kind: procedure
platform: Windows Server 2016+, Windows 10/11
version: Voorbeeld-CVE hoort bij de PrintNightmare-periode (2021); controleer actuele updates in je omgeving
difficulty: gemiddeld
tech: [Windows, Print Spooler, PowerShell, Groepsbeleid]
tags: [print spooler, spooler, printnightmare, cve-2021-34527, point and print, domeincontroller, hardening, service uitschakelen, Set-Service, Stop-Service, attack surface, printserver]
wp: [B1-K1-W1, B1-K1-W2]
related: [printserver-print-management-add-printer, windows-printerbeheer-powershell, windows-gpo-security-baseline-hardening, windows-persistentie-controleren-taken-services-runkeys]
rights: Beheerrechten op de server voor het stoppen of uitschakelen van een service
status: official
errorcodes: []
source: Microsoft Learn - Service-beheer in PowerShell (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/set-service | official | 2026-12-01
source: Microsoft Security Response Center (niet live gecontroleerd) | https://msrc.microsoft.com/ | general | 2026-12-01
---
## Doel

De Print Spooler-service (`Spooler`) draait standaard op veel Windows-systemen, ook waar nooit wordt geprint. Een service die niet nodig is, vergroot het aanvalsoppervlak. Servers en vooral domeincontrollers hebben de Spooler normaal gesproken niet nodig. Dit artikel beschrijft hoe je dat nagaat en veilig uitzet.

## Wanneer gebruik je dit?

- Domeincontrollers, fileservers en applicatieservers waarop niemand print.
- Na een securitymelding over de Print Spooler.
- Bij de uitrol van een hardeningbaseline.

Zet de Spooler **niet** uit op printservers en op werkplekken waar gebruikers printen.

## Stappen

1. Inventariseer welke servers de Spooler hebben draaien.
2. Controleer of er printers, printqueues of afhankelijke software zijn.
3. Test uitzetten op een niet-productieserver.
4. Zet uit via groepsbeleid of `Set-Service` en controleer.

## Commando's

Status van de service:

```powershell safe
Get-Service -Name Spooler | Select-Object Name, Status, StartType
```

Wat hangt van de Spooler af (afhankelijkheden):

```powershell safe
Get-Service -Name Spooler | Select-Object -ExpandProperty DependentServices
```

Controleren of er printers zijn geïnstalleerd:

```powershell safe
Get-Printer | Select-Object Name, DriverName, PortName
```

Service stoppen en uitzetten (wijzigt de service; reversibel met `Set-Service ... Automatic`):

```powershell change admin
Stop-Service -Name Spooler -Force
Set-Service -Name Spooler -StartupType Disabled
```

Terugzetten als het toch nodig blijkt:

```powershell change admin
Set-Service -Name Spooler -StartupType Automatic
Start-Service -Name Spooler
```

Inventarisatie over meerdere servers via een lijst (voorbeeld: `servers.txt` met één servernaam per regel):

```powershell safe
Get-Content .\servers.txt | ForEach-Object {
  Get-Service -ComputerName $_ -Name Spooler -ErrorAction SilentlyContinue |
    Select-Object MachineName, Status, StartType
}
```

## Point and Print

Als de Spooler wel moet draaien (printserver), beperk dan wie printerdrivers mag installeren. Groepsbeleid: Computer Configuration > Administrative Templates > Printers > **Point and Print Restrictions** (alleen toegestane servers, beheerder nodig voor driverinstallatie). De precieze instellingen en registerwaarden zijn in de loop van de jaren aangescherpt door updates; volg de actuele Microsoft-richtlijn.

## Veelvoorkomende fouten

- **Print stopt in de omgeving.** De Spooler stond uit op een server die wel de printqueue host. Zet de service terug.
- **`Get-Service -ComputerName` werkt niet in PowerShell 7.** Gebruik `Invoke-Command` of `Get-CimInstance Win32_Service` op afstand.
- **Beleid zet de service steeds terug aan.** Controleer een conflict tussen lokale instelling en GPO.

## Controle achteraf

1. `Get-Service Spooler` toont `Stopped` en `Disabled`.
2. Controleer na een herstart dat de service niet automatisch start.
3. Meld uitzonderingen (printservers) in je asset- of CMDB-register.

## Waarschuwingen

> [!WAARSCHUWING] Een domeincontroller die ook als printserver is gebruikt, is een ontwerpfout. Verplaats de printfunctie naar een aparte server voordat je de Spooler op de DC uitzet.
> [!TIP] Leg per servertype vast of de Spooler aan of uit hoort te staan; dat maakt latere audits eenvoudig.

---
id: ldap-signing-channel-binding-voorbereiden
title: LDAP signing en channel binding voorbereiden - eerst meten, dan afdwingen
category: security
subcategory: Windows, AD en identiteit
description: Stapsgewijze voorbereiding op het afdwingen van LDAP signing en LDAP channel binding op domeincontrollers, met logging van onveilige clients voordat je het beleid aanscherpt.
kind: procedure
platform: Windows Server 2016+ domeincontrollers
version: Waarden en gebeurtenis-ID's moeten voor je eigen Windows Server-versie worden gecontroleerd
difficulty: gevorderd
tech: [Active Directory, LDAP, LDAPS, Groepsbeleid, Event Viewer]
tags: [ldap signing, channel binding, ldaps, simple bind, ldap server signing requirements, LDAPServerIntegrity, LdapEnforceChannelBinding, event 2889, event 3039, directory service log, domeincontroller, hardening, relay]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-smb-signing-encryptie-ntlm-hardening, ldp-adsi-edit-concept, ntlm-gebruik-auditen-uitfaseren, windows-gpo-security-baseline-hardening, ad-kerberoasting-asrep-delegation-hardening]
rights: Beheerrechten op de domeincontroller
status: unverified
errorcodes: []
source: Microsoft Learn - Active Directory (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview | unverified | 2026-12-01
---
## Doel

LDAP-verkeer zonder signing of versleuteling kan worden afgeluisterd of doorgestuurd (relay). Domeincontrollers kunnen worden ingesteld om **LDAP signing** te eisen, en **channel binding** koppelt een LDAP-sessie aan de onderliggende TLS-verbinding. Het afdwingen zonder voorbereiding breekt oude applicaties, printers en scanners die LDAP gebruiken. Dit artikel beschrijft de volgorde: eerst zien welke clients onveilig verbinden, dan pas aanscherpen.

> [!VERIFIEER] Dit artikel is gebaseerd op algemene kennis van de instellingen. Controleer registerpaden, waarden en event-ID's in de actuele Microsoft-documentatie en op een testomgeving voordat je ze gebruikt.

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| LDAP signing | Berichten zijn voorzien van een handtekening zodat manipulatie wordt gezien |
| Simple bind | Aanmelden met naam en wachtwoord in leesbare vorm over poort 389 zonder TLS |
| LDAPS | LDAP over TLS (poort 636) |
| Channel binding | De LDAP-authenticatie is gekoppeld aan het TLS-kanaal |

## Stappen

1. **Inventariseer** applicaties die LDAP gebruiken (printers, scanners, SSO-systemen, oudere Linux-clients, monitoringtools).
2. **Zet diagnostische logging aan** op de domeincontrollers zodat onveilige binds worden gelogd.
3. **Verzamel** een of twee weken aan gegevens.
4. **Zet clients om** naar LDAPS of een Kerberos/SASL-bind met signing.
5. **Dwing af** in een testgroep en daarna op alle DC's.

## Commando's

Huidige instelling lezen op een domeincontroller. De waarde `LDAPServerIntegrity` staat onder de NTDS-parameters; 1 betekent signing wordt onderhandeld, 2 betekent verplicht.

```powershell safe
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters' -Name LDAPServerIntegrity -ErrorAction SilentlyContinue
```

Diagnostische logging voor LDAP-interface-events verhogen (registerinstelling "16 LDAP Interface Events"). Dit levert extra events in het Directory Service-log; zet het na afloop weer terug.

```powershell change admin
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Diagnostics' -Name '16 LDAP Interface Events' -Value 2
```

Onveilige binds zoeken in het Directory Service-log (event 2889 hoort bij clients die zonder signing of via simple bind verbinden):

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName='Directory Service'; Id=2889 } -MaxEvents 50 |
  Select-Object TimeCreated, Message
```

Dezelfde logging weer terugzetten naar niet-uitgebreid:

```powershell change admin
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Diagnostics' -Name '16 LDAP Interface Events' -Value 0
```

## Beleid afdwingen

Via groepsbeleid op de domeincontrollers: Computer Configuration > Windows Settings > Security Settings > Local Policies > Security Options > **Domain controller: LDAP server signing requirements** (Require signing). Voor channel binding bestaat een aparte instelling (en registerwaarde `LdapEnforceChannelBinding` onder de NTDS-parameters) met de standen Uit, Wanneer ondersteund en Altijd. Bepaal de juiste stand op basis van je gemeten clients.

## Voorbeeld

Na een week logging blijkt dat `printer-02` en `monitor-01` via simple bind aanmelden. De printerleverancier biedt LDAPS aan; de monitoringtool kan worden omgezet naar LDAPS. Na omzetting is een week lang geen event 2889 meer gezien; daarna wordt signing verplicht gesteld op één DC, en na een week op alle DC's.

## Veelvoorkomende fouten

- **Meteen verplicht stellen zonder meting.** Applicaties met LDAP-binds stoppen.
- **LDAPS niet beschikbaar.** De DC heeft een certificaat nodig met de juiste hostnaam (zie `windows-certificaatarchieven-certlm-certmgr-cert-drive`).
- **Logging blijft aan.** Meer verbose logging kost schijfruimte en prestaties.

## Controle achteraf

1. Test een LDAP-verbinding met en zonder signing met `ldp.exe` (zie `ldp-adsi-edit-concept`).
2. Controleer dat er geen nieuwe waarschuwingen in het Directory Service-log verschijnen.

## Waarschuwingen

> [!WAARSCHUWING] Pas de instelling eerst toe op één DC of testomgeving en houd een rollbackplan klaar. Gebruikers merken fouten via applicaties, niet via Windows zelf.

---
id: ntlm-gebruik-auditen-uitfaseren
title: NTLM-gebruik in kaart brengen en gefaseerd uitfaseren
category: security
subcategory: Windows, AD en identiteit
description: Aanpak om te zien waar NTLM nog wordt gebruikt, de bronnen op te schonen en daarna NTLM te beperken met auditmodus voor blokkeren.
kind: procedure
platform: Windows Server 2016+, Windows 10/11, Active Directory
version: Beleidsnamen en logpaden moeten per Windows-versie worden gecontroleerd
difficulty: gevorderd
tech: [Active Directory, NTLM, Kerberos, Groepsbeleid, Event Viewer]
tags: [ntlm, uitfaseren, audit ntlm, restrict ntlm, kerberos, ntlmv2, event 4776, ntlm operational, spn, ip-adres, fallback, groepsbeleid, ntlm blokkeren]
wp: [B1-K1-W2, B1-K2-W1]
related: [kerberos-ntlm-authenticatie-klist, windows-smb-signing-encryptie-ntlm-hardening, pass-the-hash-concept-mitigaties, protected-users-groep-inzet-ad, ldap-signing-channel-binding-voorbereiden]
rights: Domeinbeheer en beheerrechten op de domeincontroller voor beleid en logs
status: unverified
errorcodes: []
source: Microsoft Learn - Windows security (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/ | unverified | 2026-12-01
---
## Doel

NTLM is een ouder authenticatieprotocol dat nog veel wordt gebruikt als fallback, bijvoorbeeld bij verbinden op IP-adres, bij ontbrekende SPN's of bij oude applicaties. Het is gevoeliger voor relay- en hash-aanvallen dan Kerberos. Het doel is NTLM niet in een keer uit te zetten, maar te **meten, op te lossen en pas dan te beperken**.

> [!VERIFIEER] De beleidsnamen, logpaden en event-ID's in dit artikel zijn gebaseerd op algemene kennis. Controleer ze op een testomgeving en in de actuele documentatie.

## Wanneer gebruik je dit?

- Als onderdeel van een hardeningprogramma of een auditbevinding "NTLM nog actief".
- Voor je Protected Users inzet of LDAP/SMB-signing aanscherpt.

## Aanpak in fasen

| Fase | Doel | Actie |
| --- | --- | --- |
| 1 Meten | Zien wie NTLM gebruikt | Auditbeleid aan, events verzamelen |
| 2 Oplossen | Oorzaak wegnemen | Op FQDN verbinden, SPN's repareren, apps bijwerken |
| 3 Uitzonderingen | Bewust accepteren | Uitzonderingenlijst met eigenaar en einddatum |
| 4 Beperken | Blokkeren waar mogelijk | Beleid op "deny" in testgroep, dan breder |

## Commando's

Op een domeincontroller of server de NTLM-gerelateerde instellingen bekijken (Security Options in lokaal beleid):

```powershell safe
secedit /export /cfg "$env:TEMP\secpol.inf" /areas SECURITYPOLICY
Select-String -Path "$env:TEMP\secpol.inf" -Pattern 'NTLM|LmCompatibilityLevel'
```

Inloggebeurtenissen met NTLM-validatie op een DC (event 4776 "The computer attempted to validate the credentials for an account"):

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4776 } -MaxEvents 100 |
  Select-Object TimeCreated, Message
```

Aanmeldingen waar het pakket NTLM is (event 4624 met `AuthenticationPackageName` gelijk aan NTLM):

```powershell safe
$xpath = "*[System[(EventID=4624)] and EventData[Data[@Name='AuthenticationPackageName']='NTLM']]"
Get-WinEvent -LogName Security -FilterXPath $xpath -MaxEvents 50 |
  Select-Object TimeCreated, Id
```

Een client controleren of een Kerberos-ticket voor een doelservice kan worden verkregen:

```cmd safe
klist get cifs/fs01.contoso.local
```

## Beleid (groepsbeleid)

Onder Computer Configuration > Windows Settings > Security Settings > Local Policies > Security Options staan de instellingen **Network security: Restrict NTLM** met onder meer audit-opties voor inkomend verkeer en voor het domein. De audit-instellingen schrijven gebeurtenissen naar een eigen NTLM-log onder Applications and Services Logs > Microsoft > Windows > NTLM > Operational. Zet eerst alleen audit aan en kijk pas na een representatieve periode naar blokkeren.

Daarnaast bepaalt **LAN Manager authentication level** (`LmCompatibilityLevel`) welke NTLM-versies worden gebruikt; het doel is NTLMv2 alleen, maar controleer eerst de clients.

## Veelvoorkomende fouten

- **Verbinden op IP-adres of alias.** Kerberos heeft een hostnaam met SPN nodig; gebruik de FQDN.
- **Dubbele of ontbrekende SPN's.** Controleer met `setspn -X` of een service een geldige registratie heeft.
- **Te vroeg blokkeren.** Oude applicaties of scanners vallen om.
- **Tijdverschil.** Kerberos faalt bij een groot tijdverschil en valt terug op NTLM.

## Controle achteraf

1. Het aantal NTLM-events per bron daalt na elke opschoonstap; gebruik `Group-Object` op de bron.
2. De uitzonderingenlijst is compleet en heeft een eigenaar.

## Waarschuwingen

> [!WAARSCHUWING] Zet blokkeren nooit direct domeinbreed aan. Gebruik een testgroep en houd een terugdraaiplan klaar.

---
id: pass-the-hash-concept-mitigaties
title: Pass-the-hash en pass-the-ticket - concept en verdedigingsmatrix
category: security
subcategory: Windows, AD en identiteit
description: Uitleg van hergebruik van gestolen hashes en tickets in Windows-domeinen en een matrix die per aanvalsstap aangeeft welke verdedigende maatregel erbij hoort.
kind: concept
platform: Windows 10/11, Windows Server 2016+, Active Directory
version: Concept; beschikbaarheid van maatregelen verschilt per Windows-versie en licentie
difficulty: gevorderd
tech: [Windows, Active Directory, NTLM, Kerberos]
tags: [pass the hash, pth, pass the ticket, ptt, credential theft, inloggegevens stelen, laterale beweging, lateral movement, ntlm hash, kerberos ticket, credential guard, protected users, laps, tiering, hash hergebruik, defensief, mitigaties]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-credential-guard-lsass-bescherming, ad-tiering-model-admin-hardening, protected-users-groep-inzet-ad, wachtwoordbeleid-laps, ntlm-gebruik-auditen-uitfaseren, kerberos-ntlm-authenticatie-klist, windows-security-event-ids-4624-4625, ad-kerberoasting-asrep-delegation-hardening]
rights: Alleen uitleg; de genoemde controlecommando's zijn leesacties
status: general
errorcodes: []
source: Microsoft Learn - Windows security (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/ | general | 2026-12-02
source: Microsoft Learn - Best practices for securing Active Directory (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/security-best-practices/best-practices-for-securing-active-directory | general | 2026-12-02
---
## Doel

Pass-the-hash (PtH) en pass-the-ticket (PtT) zijn technieken waarbij een aanvaller geen wachtwoord kraakt maar een **al bestaand authenticatiegeheim hergebruikt**: de NTLM-hash van een account of een Kerberos-ticket. Dit artikel legt het principe uit vanuit de verdediger en koppelt elke stap aan een maatregel. Er staan bewust geen aanvalsinstructies in.

## Het principe in twee zinnen

Bij NTLM-authenticatie bewijst een client dat hij de hash kent, niet dat hij het wachtwoord kent. Bij Kerberos bewijst een ticket dat de KDC de gebruiker al heeft gecontroleerd. Wie zo'n hash of ticket uit het geheugen van een gecompromitteerde machine haalt, kan zich als die gebruiker voordoen zonder het wachtwoord te kennen.

## Wanneer gebruik je dit?

- Je moet uitleggen waarom een **lokale beheerder op één werkstation** een domeinbreed risico kan worden.
- Je rangschikt maatregelen (LAPS, tiering, Credential Guard) op effect in plaats van op volgorde van binnenkomst.
- Je beoordeelt een pentestrapport met de bevinding "hergebruik van referenties".

## Verdedigingsmatrix

| Aanvalsstap | Wat een aanvaller nodig heeft | Maatregel | Bestaand artikel |
| --- | --- | --- | --- |
| Geheimen uit geheugen lezen | Beheerrechten of SYSTEM op een machine waar een ander ingelogd is | Credential Guard, LSA-bescherming (RunAsPPL), minder interactieve beheerlogons | `windows-credential-guard-lsass-bescherming` |
| Dezelfde lokale beheerder-hash elders gebruiken | Identiek lokaal Administrator-wachtwoord op meerdere machines | Windows LAPS: uniek, roterend wachtwoord per machine | `wachtwoordbeleid-laps` |
| Hoge account laten inloggen op lage machine | Een beheerder die op een gewone pc inlogt | Tiering en PAW: hoge accounts loggen nooit in op lagere tiers | `ad-tiering-model-admin-hardening` |
| NTLM hergebruiken | NTLM-verkeer in het netwerk | NTLM beperken en uitfaseren, SMB-signing | `ntlm-gebruik-auditen-uitfaseren` |
| Tickets langdurig misbruiken | Gestolen TGT of servicekaartje | Protected Users (kortere TGT-levensduur, geen NTLM), monitoring op afwijkend gebruik | `protected-users-groep-inzet-ad` |
| Beheer op afstand zonder referenties op het doel | Wachtwoord getypt op de doelserver | Restricted Admin of Remote Credential Guard bij RDP | `rdp-restricted-admin-remote-credential-guard` |

## Commando's voor een eerste beeld

Toon of Credential Guard of LSA-bescherming actief is (leesactie):

```powershell safe
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard |
    Select-Object SecurityServicesConfigured, SecurityServicesRunning
```

Bekijk welke accounts lid zijn van de lokale groep Administrators op deze machine:

```powershell safe
Get-LocalGroupMember -Group 'Administrators' | Select-Object Name, ObjectClass, PrincipalSource
```

Welke Kerberos-tickets heeft de huidige sessie (laat zien wat er te stelen valt):

```cmd safe
klist
```

## Voorbeeld

Een helpdeskmedewerker heeft op alle 400 werkstations hetzelfde lokale Administrator-wachtwoord. Eén gecompromitteerde pc geeft daardoor lokale beheerderstoegang tot alle andere. Volgorde van maatregelen: (1) LAPS uitrollen zodat elk wachtwoord uniek is, (2) het domeinaccount van de helpdesk uit de lokale Administrators halen en per taak delegeren, (3) Credential Guard aanzetten op nieuwe hardware, (4) beheerders met een apart beheeraccount laten werken.

## Veelvoorkomende fouten

- **Alleen op wachtwoordsterkte sturen.** Een lang wachtwoord helpt niet als de hash zelf bruikbaar is.
- **Hoge accounts voor dagelijks werk.** Een Domain Admin die op een werkstation inlogt laat daar bruikbaar materiaal achter.
- **Maatregelen als vinkje.** Credential Guard zonder ondersteunde hardware draait niet; controleer `SecurityServicesRunning`.
- **Vergeten dat tickets blijven werken.** Een wachtwoordreset maakt de hash ongeldig, maar bestaande tickets leven tot hun einde.

## Controle achteraf

1. Op een steekproef van machines staat Credential Guard of RunAsPPL aan.
2. Elk lokaal Administrator-wachtwoord is uniek (LAPS-attribuut per computer aanwezig).
3. Beheeraccounts verschijnen alleen in 4624-events op machines van hun eigen tier.

> [!INFO] De uitkomst `SecurityServicesRunning` is een lijst met codes; de betekenis staat in de Microsoft-documentatie voor Device Guard. Lees die lijst mee voordat je conclusies trekt.

## Waarschuwingen

> [!WAARSCHUWING] Test geen aanvalstools op productiesystemen. Laat een pentest altijd schriftelijk afbakenen en voer die uit in een afgesproken venster.


---
id: paw-privileged-access-workstation-concept
title: Privileged Access Workstation (PAW) - concept en inrichting
category: security
subcategory: Windows, AD en identiteit
description: Wat een PAW is, welke eisen eraan horen te gelden en hoe je klein begint met een speciaal beheerapparaat zonder meteen een volledig tiermodel te bouwen.
kind: concept
platform: Windows 10/11, Windows Server 2016+
version: Concept; Microsoft beschrijft het ook als onderdeel van het enterprise access model
difficulty: gevorderd
tech: [Windows, Active Directory, Intune, Groepsbeleid]
tags: [paw, privileged access workstation, beheerwerkplek, secure admin workstation, saw, jump server, bastion, tiering, beheeraccount, admin workstation, clean source, hardening, applocker, wdac, bitlocker]
wp: [B1-K1-W2, B1-K2-W1]
related: [ad-tiering-model-admin-hardening, windows-credential-guard-lsass-bescherming, applocker-wdac-toepassingsbeheer-concept, rdp-restricted-admin-remote-credential-guard, entra-conditional-access-concept, pass-the-hash-concept-mitigaties, entra-emergency-access-accounts]
rights: Concept; het inrichten vraagt beheerrechten op Groepsbeleid of Intune
status: general
errorcodes: []
source: Microsoft Learn - Privileged access devices (niet live gecontroleerd) | https://learn.microsoft.com/en-us/security/privileged-access-workstations/privileged-access-devices | general | 2026-12-02
---
## Doel

Een **Privileged Access Workstation (PAW)** is een apart, strak ingericht apparaat waarvan een beheerder uitsluitend zijn beheeraccounts gebruikt. Het idee: de plek waar een hoog account wordt getypt of gebruikt moet zo schoon zijn dat een aanvaller er geen toegang toe krijgt via e-mail, browsen of een besmette USB-stick.

## Wanneer gebruik je dit?

- Beheerders doen dagelijks werk en beheer op dezelfde laptop.
- Domain Admins of Entra-beheerders hebben interactieve sessies op gewone werkstations.
- Je wilt een eerste concrete stap in de richting van het tiermodel zonder een groot project.

## Kenmerken van een PAW

| Eigenschap | Waarom |
| --- | --- |
| Geen e-mail en geen algemeen internet | Voorkomt de meest voorkomende binnenkomers (phishing, drive-by) |
| Alleen beheeraccount van de bijbehorende tier | Een Tier 0-PAW wordt niet gebruikt voor Tier 2-beheer |
| Toepassingsbeheer (AppLocker of WDAC) | Alleen goedgekeurde beheertools mogen draaien |
| Volledige schijfversleuteling met TPM | Een gestolen PAW levert geen gegevens op |
| Secure Boot, up-to-date, geen lokale beheerder voor de gebruiker | Beperkt manipulatie |
| Beperkte netwerkroutes | Alleen naar de beheerinterfaces, niet naar het open internet |
| Beheeraccounts alleen via conditional access of vanaf PAW | Een gestolen wachtwoord werkt niet vanaf een willekeurig apparaat |

## Opties, van klein naar groot

1. **Eén fysieke PAW per beheerder** (zwaarste, schoonste).
2. **Gedeelde PAW als virtuele machine of jump host** met strenge toegang: goedkoper, maar de host zelf moet ook op niveau zijn.
3. **Gewone werkplek met Remote Credential Guard of Restricted Admin** naar een beheerserver: minder veilig, wel een goede stap voor een kleine organisatie.

> [!INFO] De volledige PAW-strategie bestaat uit meer dan een apparaat: ook accountbeleid, netwerksegmentatie en monitoring horen erbij. Zie `ad-tiering-model-admin-hardening` voor het bredere model.

## Praktische eerste stap

Controleer eerst welke beheerders ook een mailbox gebruiken met een hoog account. Zoek in Active Directory accounts in Domain Admins die een e-mailadres hebben:

```powershell safe
Import-Module ActiveDirectory
Get-ADGroupMember -Identity 'Domain Admins' -Recursive |
    Where-Object objectClass -eq 'user' |
    Get-ADUser -Properties mail, LastLogonDate |
    Select-Object SamAccountName, mail, LastLogonDate |
    Sort-Object SamAccountName
```

Een ingevuld `mail`-attribuut op een beheeraccount is een signaal dat het account ook voor gewoon werk wordt gebruikt.

## Voorbeeld

Een middelgroot bedrijf met drie systeembeheerders start met één PAW: een laptop met Windows 11 Enterprise, BitLocker met TPM, AppLocker eerst in audit-modus en daarna afdwingend, geen mailclient en een firewall die alleen verkeer naar het beheernetwerk `10.10.20.0/24` toestaat. De beheerders blijven voor mail en documenten hun gewone werkplek gebruiken en loggen alleen op de PAW in met hun `adm-`account.

## Veelvoorkomende fouten

- **De PAW toch voor mail gebruiken.** Dan is het geen PAW meer.
- **De PAW laten draaien met lokale beheerrechten voor de gebruiker.** Dan kan malware de maatregelen uitschakelen.
- **Geen herstelprocedure.** Een kapotte PAW moet snel vervangen kunnen worden; leg de bouw vast of automatiseer deze.
- **Eén PAW voor alle tiers.** Tier 0-beheer vanaf een apparaat dat ook Tier 2 beheert, hergebruikt het risico.

## Controle achteraf

1. Op de PAW zijn alleen beheeraccounts van de juiste tier ingelogd (event 4624, logon type 2 of 10).
2. De PAW heeft geen e-mailclient en blokkeert algemeen verkeer in de firewall.
3. BitLocker-status en TPM zijn in orde (`manage-bde -status`).

## Waarschuwingen

> [!WAARSCHUWING] Zorg dat er een noodroute bestaat (break-glass-account, zie `entra-emergency-access-accounts`) voordat je toegang beperkt tot alleen de PAW.


---
id: privileged-groepen-audit-domain-admins-powershell
title: Privileged groepen in AD periodiek auditen - Domain Admins en consorten
category: security
subcategory: Windows, AD en identiteit
description: Per kwartaal controleren wie in Domain Admins, Enterprise Admins, Schema Admins en andere hoge AD-groepen zit, met een rapport dat afwijkingen zichtbaar maakt.
kind: procedure
platform: Windows Server 2016+, PowerShell ActiveDirectory-module
version: ActiveDirectory-module (RSAT); groepsnamen kunnen in andere talen anders heten
difficulty: gemiddeld
tech: [PowerShell, Active Directory]
tags: [domain admins, enterprise admins, schema admins, administrators, account operators, backup operators, privileged groups, beheerdersgroepen, audit, recursive, nested groups, geneste groepen, get-adgroupmember, rapport, toegangsreview, least privilege]
wp: [B1-K1-W2, B1-K2-W1]
related: [ad-adminsdholder-admincount, ad-tiering-model-admin-hardening, serviceaccounts-eigenaarschap-levenscyclus, gecompromitteerd-account-afhandelen, tijdelijke-verhoogde-rechten-goedkeuren, windows-security-event-ids-4624-4625]
rights: Lezen in AD kan met een gewone domeingebruiker; groepsleden verwijderen vraagt delegatie
status: official
errorcodes: []
source: Microsoft Learn - Get-ADGroupMember (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/activedirectory/get-adgroupmember | official | 2026-12-02
source: Microsoft Learn - Appendix B Privileged Accounts and Groups in Active Directory (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/security-best-practices/appendix-b--privileged-accounts-and-groups-in-active-directory | official | 2026-12-02
---
## Doel

Hoge groepen zoals Domain Admins en Enterprise Admins geven vrijwel onbeperkte macht. In de praktijk groeien ze langzaam aan: een tijdelijke beheerder die nooit is verwijderd, een serviceaccount in Domain Admins, een geneste groep waar niemand meer van weet. Een vast terugkerend rapport maakt dat zichtbaar.

## Wanneer gebruik je dit?

- Elk kwartaal als vaste controle, of na een wisseling van beheerders.
- Na een incident (zie `gecompromitteerd-account-afhandelen`) om te zien of rechten zijn toegevoegd.
- Als voorbereiding op een audit of toegangsreview.

## Welke groepen horen op de lijst

| Groep | Bereik | Opmerking |
| --- | --- | --- |
| Enterprise Admins | Forest | Zou normaal leeg zijn; alleen tijdelijk gevuld |
| Schema Admins | Forest | Zou normaal leeg zijn |
| Domain Admins | Domein | Zo klein mogelijk |
| Administrators (Builtin) | Domein | Bevat standaard Domain Admins en Enterprise Admins |
| Account Operators, Backup Operators, Server Operators, Print Operators | Domein | Kunnen op DC's veel; meestal leeg |
| DnsAdmins | Domein | Kan invloed hebben op DNS-servers |
| Group Policy Creator Owners | Domein | Kan GPO's aanmaken |

> [!INFO] Namen verschillen per taal van het domein (bijvoorbeeld Domeinbeheerders). Zoek de groepen op via de SID als de namen niet kloppen: Domain Admins eindigt op -512, Enterprise Admins op -519, Schema Admins op -518.

## Commando's

Leden per groep, inclusief geneste leden, met laatste aanmelding:

```powershell safe
Import-Module ActiveDirectory
$groepen = 'Enterprise Admins','Schema Admins','Domain Admins','Administrators',
           'Account Operators','Backup Operators','Server Operators','Print Operators','DnsAdmins'
$rapport = foreach ($g in $groepen) {
    try {
        Get-ADGroupMember -Identity $g -Recursive -ErrorAction Stop |
            Where-Object objectClass -eq 'user' |
            ForEach-Object {
                $u = Get-ADUser $_ -Properties Enabled, LastLogonDate, PasswordLastSet, PasswordNeverExpires, Description
                [pscustomobject]@{
                    Groep = $g; Account = $u.SamAccountName; Actief = $u.Enabled
                    LaatsteLogon = $u.LastLogonDate; WachtwoordGewijzigd = $u.PasswordLastSet
                    NooitVerlopen = $u.PasswordNeverExpires; Omschrijving = $u.Description
                }
            }
    } catch { Write-Warning "Groep $g niet gevonden: $($_.Exception.Message)" }
}
$rapport | Sort-Object Groep, Account | Format-Table -AutoSize
```

Het rapport bewaren met datum om verschillen te vergelijken:

```powershell change
$pad = "C:\Rapporten\privileged-$(Get-Date -Format yyyy-MM-dd).csv"
New-Item -ItemType Directory -Path (Split-Path $pad) -Force | Out-Null
$rapport | Export-Csv -Path $pad -NoTypeInformation -Encoding UTF8
```

Verschil met de vorige maand tonen (twee exportbestanden):

```powershell safe
$oud = Import-Csv 'C:\Rapporten\privileged-2026-11-01.csv'
$nieuw = Import-Csv 'C:\Rapporten\privileged-2026-12-01.csv'
Compare-Object $oud $nieuw -Property Groep, Account |
    Select-Object @{n='Wijziging';e={ if ($_.SideIndicator -eq '=>') {'toegevoegd'} else {'verwijderd'} }}, Groep, Account
```

## Beoordelingsvragen per account

1. Heeft de persoon nog een functie die dit nodig heeft?
2. Is het een apart beheeraccount (`adm-`) en geen dagelijks account?
3. Is het een serviceaccount? Zo ja: kan het met minder rechten (gMSA, delegatie)?
4. Is `LaatsteLogon` leeg of ouder dan 90 dagen? Dan is het account mogelijk vergeten.

## Voorbeeld

Het rapport toont `svc-backup` in Domain Admins met `NooitVerlopen = True`. Uitzoeken blijkt dat de back-upsoftware ooit Domain Admin eiste. Vervolg: leverancierdocumentatie lezen, het serviceaccount omzetten naar de minimale rechten die de software echt nodig heeft, daarna het lid uit Domain Admins halen via een wijzigingsverzoek.

## Veelvoorkomende fouten

- **Niet recursief zoeken.** Zonder `-Recursive` mis je accounts in geneste groepen.
- **Alleen op gebruikers letten.** Computeraccounts of groepen in een hoge groep zijn ook een bevinding; sla `objectClass` daarom soms ook op.
- **Direct verwijderen zonder overleg.** Een applicatie of taak kan op het account draaien.
- **Rapport niet bewaren.** Zonder vorige versie weet je niet wat er nieuw is.

## Controle achteraf

1. Een tweede run laat de verwachte wijzigingen zien en niets onverwachts.
2. Verwijderde accounts hebben geen kapotte services of taken veroorzaakt.
3. Het rapport en de beslissingen zijn bewaard bij de wijzigingsregistratie.

## Waarschuwingen

> [!WAARSCHUWING] Verwijder nooit leden uit Domain Admins in productie zonder te weten waarvoor het account wordt gebruikt en zonder terugdraaiplan.


---
id: cmdkey-credential-manager-beheren-windows
title: Opgeslagen inloggegevens beheren met cmdkey en Credential Manager
category: security
subcategory: Windows, AD en identiteit
description: Zien, toevoegen en verwijderen van opgeslagen Windows-inloggegevens voor netwerkshares en RDP, en begrijpen waarom oude opgeslagen wachtwoorden lockouts en toegangsproblemen veroorzaken.
kind: command
platform: Windows 10/11, Windows Server
version: cmdkey is onderdeel van Windows; Credential Manager (Referentiebeheer) in het Configuratiescherm
difficulty: gemiddeld
tech: [CMD, Windows, Credential Manager]
tags: [cmdkey, credential manager, referentiebeheer, opgeslagen wachtwoord, saved credentials, net use, rdp, mstsc, lockout, vault, windows credentials, generic credentials, wachtwoord verouderd, credential hygiene]
wp: [B1-K1-W1, B1-K1-W2]
related: [ad-account-lockout-diagnose, netwerkshares-net-use-smbshare, windows-credential-guard-lsass-bescherming, gecompromitteerd-account-afhandelen, windows-tijdelijk-profiel-signin]
rights: Eigen gegevens beheer je als gewone gebruiker; die van andere gebruikers vragen hun sessie
status: official
errorcodes: [1326]
source: Microsoft Learn - cmdkey (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/cmdkey | official | 2026-12-02
---
## Doel

Windows bewaart referenties voor netwerkbronnen in de **Credential Manager**. `cmdkey` is het opdrachtregelgereedschap om die lijst te tonen, te vullen en op te schonen. Het is vooral nuttig bij onverklaarbare toegangsproblemen en lockouts.

## Wanneer gebruik je dit?

- Een gebruiker wordt telkens geblokkeerd nadat het wachtwoord is gewijzigd, omdat een oude gekoppelde schijf of taak het oude wachtwoord blijft aanbieden.
- Een share vraagt steeds om dezelfde inloggegevens of verbindt met het verkeerde account.
- Je wilt weten welke wachtwoorden op een gedeelde of overgedragen machine zijn opgeslagen.

## Commando's

Alle opgeslagen referenties van de huidige sessie tonen:

```cmd safe
cmdkey /list
```

Alleen die voor één doel tonen:

```cmd safe
cmdkey /list:fs01.contoso.local
```

Een referentie toevoegen voor een bestandsserver. Geef `/pass` zonder waarde op, dan vraagt cmdkey interactief om het wachtwoord en komt het niet in de shellhistorie:

```cmd change
cmdkey /add:fs01.contoso.local /user:CONTOSO\jdevries /pass
```

Een referentie verwijderen:

```cmd change
cmdkey /delete:fs01.contoso.local
```

## Parameters

| Schakelaar | Doel |
| --- | --- |
| `/list` | Toont opgeslagen referenties |
| `/list:<doel>` | Toont alleen referenties voor dat doel |
| `/add:<doel>` | Voegt een referentie toe voor een computer of domein |
| `/generic:<doel>` | Voegt een generieke referentie toe (gebruikt door programma's) |
| `/user:<gebruiker>` | Gebruikersnaam bij `/add` |
| `/pass` | Wachtwoord; zonder waarde vraagt cmdkey erom |
| `/delete:<doel>` | Verwijdert de referentie voor dat doel |
| `/smartcard` | Gebruikt een smartcard-referentie |

## Voorbeeld

Gebruiker `jdevries` wordt elke ochtend vergrendeld (event 4740) en de oorzaak blijkt `fs01` te zijn. Op haar pc toont `cmdkey /list` een oude vermelding voor `fs01.contoso.local` met haar vorige wachtwoord. Na `cmdkey /delete:fs01.contoso.local` en een nieuwe verbinding met het huidige wachtwoord stopt de lockout.

## Veelvoorkomende fouten

- **Alleen de eigen sessie bekijken.** `cmdkey` toont referenties van de ingelogde gebruiker; een taak onder een ander account heeft zijn eigen opslag.
- **Wachtwoord in de opdrachtregel.** Dat kan in logs of historie terechtkomen. Laat het weg zodat cmdkey vraagt.
- **Referentie verwijderen maar verbinding blijft.** Een bestaande verbinding gebruikt de oude gegevens tot je de verbinding verbreekt of opnieuw aanmeldt.
- **Foutcode 1326** bij verbinden: onjuiste gebruikersnaam of wachtwoord; kijk eerst of de opgeslagen referentie klopt.

## Controle achteraf

1. `cmdkey /list` toont geen verouderde vermelding meer voor het doel.
2. Op de domeincontroller verschijnen geen nieuwe 4740- of 4625-events voor het account.
3. Verbinden naar de share lukt met het gewenste account.

## Waarschuwingen

> [!LET OP] Referenties die in Credential Manager staan kan een beheerder op die machine ontsleutelen. Sla geen beheeraccounts op op gedeelde machines of werkplekken.


---
id: windows-4624-logon-types-lezen-tabel
title: Event 4624 lezen - logon types en velden die ertoe doen
category: security
subcategory: Windows, AD en identiteit
description: Een vaste tabel van de logon types in event 4624, welke velden je bij elk type moet bekijken en hoe je met Get-WinEvent verdachte combinaties filtert.
kind: reference
platform: Windows 10/11, Windows Server 2016+
version: Velden en logon types gelden voor moderne Windows-versies; het auditbeleid moet Logon aan hebben
difficulty: gemiddeld
tech: [Windows, PowerShell, Event Viewer]
tags: [4624, logon type, aanmeldtype, interactive, network, batch, service, unlock, remoteinteractive, cachedinteractive, rdp, event id, get-winevent, source network address, authentication package, security log, aanmeldlog, logontype 10, logontype 3]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W1]
related: [windows-security-event-ids-4624-4625, windows-auditbeleid-auditpol-4688, windows-eventlog-analyse-group-object, event-viewer-get-winevent-wevtutil, inlogaanvallen-brute-force-spraying-herkennen, rdp-hardening-nla-beheerders-checklist]
rights: Het Security-logboek lezen vraagt lokale beheerrechten of lidmaatschap van Event Log Readers
status: official
errorcodes: []
source: Microsoft Learn - 4624(S) An account was successfully logged on (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4624 | official | 2026-12-02
---
## Doel

Event **4624** wordt geschreven bij elke geslaagde aanmelding. De waarde **Logon Type** vertelt hoe de aanmelding gebeurde: aan de console, via het netwerk, via RDP, als service. Dat verschil bepaalt of een aanmelding normaal of verdacht is. Dit artikel is de opzoektabel; de algemene event-uitleg staat in `windows-security-event-ids-4624-4625`.

## Wanneer gebruik je dit?

- Je onderzoekt een melding "account X heeft ingelogd op server Y" en wilt weten of dat via RDP, netwerk of taak was.
- Je zoekt beheeraccounts die op werkstations inloggen (tiering-overtreding).
- Je schrijft een detectieregel en wilt weten welke typen je moet meenemen.

## Logon types

| Type | Naam | Betekenis | Vaak gezien als |
| --- | --- | --- | --- |
| 2 | Interactive | Aanmelding aan het toetsenbord of de console | Gebruiker die zich lokaal aanmeldt |
| 3 | Network | Verbinding via het netwerk zonder interactieve sessie | Toegang tot een share of RPC; veel ruis |
| 4 | Batch | Geplande taak onder een gebruikersaccount | Taakplanner |
| 5 | Service | Een service start onder een account | Windows-services |
| 7 | Unlock | Werkstation ontgrendeld | Gebruiker komt terug |
| 8 | NetworkCleartext | Netwerkaanmelding waarbij het wachtwoord in leesbare vorm is aangeboden | Basisauthenticatie, bijvoorbeeld IIS |
| 9 | NewCredentials | Proces met andere netwerkreferenties gestart (`runas /netonly`) | Beheerders |
| 10 | RemoteInteractive | Remote Desktop of Terminal Services | RDP-sessie |
| 11 | CachedInteractive | Aanmelding met in cache opgeslagen domeinreferenties | Laptop buiten het domein |

## Velden om altijd te bekijken

- **Subject** (wie de aanmelding startte, vaak SYSTEM bij netwerklogons) en **New Logon** (het account dat is aangemeld).
- **Logon Type** (tabel hierboven).
- **Workstation Name** en **Source Network Address**: vanaf welk apparaat of IP.
- **Authentication Package**: Kerberos of NTLM; bij NTLM ook de pakketversie.
- **Logon ID**: koppelt de aanmelding aan latere events zoals 4634 (afmelden) of 4672 (speciale rechten).

## Commando's

Recente RDP-aanmeldingen (type 10) op een server met bronadres:

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4624; StartTime = (Get-Date).AddDays(-1) } |
    ForEach-Object {
        $x = [xml]$_.ToXml()
        $d = @{}; $x.Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
        if ($d.LogonType -eq '10') {
            [pscustomobject]@{ Tijd = $_.TimeCreated; Account = "$($d.TargetDomainName)\$($d.TargetUserName)"; Bron = $d.IpAddress }
        }
    } | Sort-Object Tijd
```

Aantal aanmeldingen per type en account (om de ruis van type 3 te beoordelen):

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4624; StartTime = (Get-Date).AddHours(-4) } |
    ForEach-Object {
        $x = [xml]$_.ToXml(); $d = @{}
        $x.Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
        [pscustomobject]@{ Type = $d.LogonType; Account = $d.TargetUserName }
    } | Group-Object Type, Account | Sort-Object Count -Descending | Select-Object -First 15 Count, Name
```

## Voorbeeld

Een beheeraccount `adm-jdevries` verschijnt met type 2 op werkstation `PC-0412`. Voor Tier 0-accounts is dat een overtreding van het tiermodel: ze horen alleen op domeincontrollers en PAW's in te loggen. Onderzoek wie de gebruiker is, waarom er is ingelogd en of er na afloop nog bruikbare referenties op de machine staan.

## Veelvoorkomende fouten

- **Type 3 als verdacht zien.** Het is meestal normale share- en servicetoegang. Kijk naar patroon en bron.
- **Alleen op gebruikersnaam letten.** Machineaccounts eindigen op `$` en zijn normaal.
- **Geen auditbeleid.** Zonder subcategorie Logon in het auditbeleid worden de events niet geschreven; controleer met `auditpol`.
- **Tijdzone vergeten.** `TimeCreated` is lokale tijd; leg bij vergelijking met andere logs de tijdzone vast.

## Controle achteraf

1. De query levert het verwachte aantal events voor een bekende test-aanmelding.
2. Elke afwijkende combinatie (account, type, bron) is verklaard of doorgezet als incident.

## Waarschuwingen

> [!LET OP] Het Security-logboek bevat persoonsgegevens (gebruikers, IP's). Deel uitkomsten alleen met mensen die ze nodig hebben.


---
id: ad-replicatierechten-dcsync-audit
title: Replicatierechten op het domein auditen - wie mag DCSync-achtig lezen
category: security
subcategory: Windows, AD en identiteit
description: Controleren welke accounts de rechten Replicating Directory Changes (All) op de domeinroot hebben, zodat alleen domeincontrollers en bekende synchronisatieaccounts wachtwoordgegevens kunnen repliceren.
kind: procedure
platform: Windows Server 2016+, ActiveDirectory-module met AD:-drive
version: Rechtennamen en GUID's gelden voor Active Directory; geen versieverschil bekend
difficulty: gevorderd
tech: [PowerShell, Active Directory, ACL]
tags: [dcsync, replicating directory changes, ds-replication-get-changes, get-changes-all, replicatie, acl, domeinroot, wachtwoordhashes, krbtgt, entra connect, msol, adsync, 4662, audit, extended rights, defensief]
wp: [B1-K1-W2, B1-K2-W1]
related: [ad-tiering-model-admin-hardening, privileged-groepen-audit-domain-admins-powershell, ad-adminsdholder-admincount, windows-auditbeleid-auditpol-4688, entra-connect-hybrid-identity-concept, gecompromitteerd-account-afhandelen]
rights: Lezen van de ACL kan met een gewone domeingebruiker; auditregels instellen vraagt Domain Admin
status: official
errorcodes: []
source: Microsoft Learn - Get-Acl (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/get-acl | official | 2026-12-02
source: Microsoft Learn - Best practices for securing Active Directory (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/security-best-practices/best-practices-for-securing-active-directory | general | 2026-12-02
---
## Doel

Active Directory repliceert tussen domeincontrollers via twee uitgebreide rechten op de domeinroot: **Replicating Directory Changes** en **Replicating Directory Changes All**. Een account dat beide heeft kan met de replicatie-API gegevens opvragen die normaal alleen DC's mogen zien, waaronder wachtwoordhashes. Dat staat bekend als een DCSync-aanval. Wie deze rechten heeft is dus een Tier 0-identiteit. Dit artikel laat zien hoe je de lijst controleert.

## Wanneer gebruik je dit?

- Bij de jaarlijkse AD-securityreview of na een incident met een beheeraccount.
- Na het installeren of verwijderen van Entra Connect of andere synchronisatiesoftware.
- Wanneer een pentestrapport meldt dat een gewone groep replicatierechten heeft.

## Wat is normaal

| Houder | Verwachting |
| --- | --- |
| Domain Controllers, Enterprise Domain Controllers, Enterprise Read-only Domain Controllers | Normaal |
| Administrators (Builtin), Domain Admins, Enterprise Admins | Normaal, via de standaard ACL |
| Synchronisatieaccount van Entra Connect (Password Hash Sync) | Verwacht, als die functie aan staat |
| Een back-up- of migratietool | Mogelijk; moet gedocumenteerd zijn |
| Een gewone gebruiker of generieke groep | Bevinding |

## Commando's

De twee rechten hebben vaste GUID's: `1131f6aa-9c07-11d1-f79f-00c04fc2dcd2` (Get-Changes) en `1131f6ad-9c07-11d1-f79f-00c04fc2dcd2` (Get-Changes-All). Lijst van alle houders op de domeinroot:

```powershell safe
Import-Module ActiveDirectory
$root = (Get-ADDomain).DistinguishedName
$guids = '1131f6aa-9c07-11d1-f79f-00c04fc2dcd2','1131f6ad-9c07-11d1-f79f-00c04fc2dcd2'
(Get-Acl -Path "AD:\$root").Access |
    Where-Object { $_.ObjectType -in $guids -and $_.AccessControlType -eq 'Allow' } |
    Select-Object IdentityReference, ObjectType, ActiveDirectoryRights |
    Sort-Object IdentityReference
```

De uitkomst vergelijk je met de tabel hierboven. Let op identiteiten die niet in de lijst met normale houders staan, en op groepen met een brede ledenlijst.

Auditing van pogingen kan met het auditbeleid voor Directory Service Access; event 4662 meldt dan het gebruikte recht. Controleer de instelling:

```cmd safe admin
auditpol /get /subcategory:"Directory Service Access"
```

## Voorbeeld

De output toont naast de verwachte DC-groepen ook `CONTOSO\svc-oldsync`. Navraag: dit account hoorde bij een oude dirsync-installatie die in 2021 is afgebouwd. Vervolg: bevestig dat geen service meer onder dit account draait, verwijder de replicatierechten via een wijzigingsverzoek, schakel het account uit en bewaar de beslissing. Rotatie van het `krbtgt`-wachtwoord volgens de eigen procedure hoort bij een bevestigd misbruik, niet bij een opschoning.

## Veelvoorkomende fouten

- **Alleen naar groepsleden kijken.** De rechten zitten in de ACL, niet in een groep als je het niet controleert.
- **Alleen één van de twee rechten bekijken.** Voor misbruik zijn beide nodig; een account met slechts één is toch een afwijking.
- **Recht intrekken zonder test.** Een synchronisatieservice kan stoppen.
- **Nooit controleren na Entra Connect-wijzigingen.** Het synchronisatieaccount wordt dan blijvend aangemaakt of vergeten.

## Controle achteraf

1. De query laat alleen goedgekeurde identiteiten zien en het resultaat is bewaard.
2. Replicatie en synchronisatie werken nog; controleer met `repadmin /replsummary` en de synchronisatiestatus.
3. Een auditregel of SIEM-melding voor ongebruikelijke 4662-events met deze GUID's is actief.

## Waarschuwingen

> [!WAARSCHUWING] Pas ACL's op de domeinroot nooit lichtvaardig aan. Een fout kan replicatie of synchronisatie verbreken; doe wijzigingen via een goedgekeurd wijzigingsverzoek met back-up.

---
id: gpp-cpassword-sysvol-opsporen-opruimen
title: Wachtwoorden in Group Policy Preferences (cpassword) opsporen en opruimen
category: security
subcategory: Windows, AD en identiteit
description: SYSVOL doorzoeken op oude Group Policy Preferences met een cpassword-attribuut, begrijpen waarom die niet veilig zijn en veilig vervangen door LAPS of een gMSA.
kind: procedure
platform: Windows Server 2008 R2 tot en met 2022 (SYSVOL), domeinclients
version: Sinds MS14-025 kan Windows geen nieuwe wachtwoorden meer in Group Policy Preferences opslaan; bestaande bestanden blijven staan
difficulty: gemiddeld
tech: [PowerShell, Active Directory, Groepsbeleid]
tags: [gpp, group policy preferences, cpassword, sysvol, groups.xml, services.xml, scheduledtasks.xml, drives.xml, ms14-025, kb2962486, wachtwoord in groepsbeleid, laps, gmsa, credential hygiene, lokale beheerder, opschonen]
wp: [B1-K1-W2, B1-K2-W1]
related: [wachtwoordbeleid-laps, windows-laps-cmdlets-beheer, ad-gmsa-gebruik-beheren, windows-gpo-security-baseline-hardening, serviceaccounts-eigenaarschap-levenscyclus, gecompromitteerd-account-afhandelen]
rights: Lezen van SYSVOL kan voor elke domeingebruiker; wijzigen van een GPO vraagt rechten op de GPO
status: official
errorcodes: []
source: Microsoft Security Bulletin MS14-025 (niet live gecontroleerd) | https://learn.microsoft.com/en-us/security-updates/securitybulletins/2014/ms14-025 | official | 2026-12-02
---
## Doel

In oudere domeinen werden lokale beheerderswachtwoorden of serviceaccountwachtwoorden via **Group Policy Preferences (GPP)** uitgerold. Het wachtwoord staat dan als `cpassword` in een XML-bestand in SYSVOL, versleuteld met een sleutel die Microsoft publiek heeft gemaakt. Iedere domeingebruiker kan SYSVOL lezen, dus iedere domeingebruiker kan zo'n wachtwoord ontsleutelen. Dit artikel helpt je bestaande restanten te vinden en te verwijderen.

## Wanneer gebruik je dit?

- Bij overname van een oud domein of een eerste securityreview.
- Na de melding van een pentest dat er wachtwoorden in SYSVOL staan.
- Voordat je een nieuw lokaal-beheerderswachtwoordbeleid met LAPS invoert.

## Bestanden waar het in voor kan komen

| Bestand | Preference |
| --- | --- |
| `Groups.xml` | Lokale gebruikers en groepen |
| `Services.xml` | Services |
| `ScheduledTasks.xml` | Geplande taken |
| `DataSources.xml` | Gegevensbronnen |
| `Drives.xml` | Netwerkschijven |
| `Printers.xml` | Printers |

## Commando's

Zoek alle XML-bestanden in SYSVOL met het attribuut `cpassword` (leesactie, kan op een grote SYSVOL even duren):

```powershell safe
$sysvol = "\\$env:USERDNSDOMAIN\SYSVOL"
Get-ChildItem -Path $sysvol -Recurse -Include *.xml -ErrorAction SilentlyContinue |
    Select-String -Pattern 'cpassword="[^"]+"' |
    Select-Object Path, LineNumber |
    Sort-Object Path
```

Toon welke GPO erbij hoort: het GUID in het pad (`{...}`) is de GPO-id. Zoek de naam op:

```powershell safe
Import-Module GroupPolicy
Get-GPO -Guid '31B2F340-016D-11D2-945F-00C04FB984F9' | Select-Object DisplayName, Id, GpoStatus
```

De GUID hierboven is de bekende Default Domain Policy; vervang door het GUID uit jouw zoekresultaat.

## Opruimprocedure

1. **Noteer** per gevonden bestand welke GPO, welk account en welke doelmachines erbij horen.
2. **Beschouw het wachtwoord als bekend.** Wijzig het wachtwoord van het betrokken account, ook als het "al jaren niet misbruikt" lijkt.
3. **Vervang het mechanisme**: lokaal beheerderswachtwoord door Windows LAPS, serviceaccount door een gMSA, taak onder SYSTEM waar mogelijk.
4. **Verwijder de preference** uit de GPO via de Group Policy Management Console; controleer daarna dat het bestand uit SYSVOL verdwenen is (de console schrijft het bij een wijziging opnieuw).
5. **Test** op een pilotgroep vóór je de GPO op alle machines laat.

## Voorbeeld

`Groups.xml` in een GPO "Werkstations - lokale beheerder" bevat `cpassword`. Machines krijgen via de GPO een lokaal beheerdersaccount `helpdesk-local`. Aanpak: LAPS-beleid maken en op de OU toepassen, het account `helpdesk-local` met een uniek wachtwoord laten beheren, het wachtwoord op alle machines roteren, de preference uit de GPO halen en de zoekopdracht opnieuw uitvoeren tot geen treffer meer verschijnt.

## Veelvoorkomende fouten

- **Alleen de GPO aanpassen en het wachtwoord laten staan.** Het oude wachtwoord is lang bekend en blijft op machines geldig.
- **Bestand rechtstreeks uit SYSVOL verwijderen.** Doe wijzigingen via het GPO-beheer, anders raken GPO-versies in de war.
- **Alleen `Groups.xml` controleren.** Andere preferences kunnen ook wachtwoorden bevatten.
- **Vergeten dat back-ups en replica's het ook bevatten.** Controleer ook oude SYSVOL-kopieën en scriptmappen.

## Controle achteraf

1. De zoekopdracht geeft geen resultaat meer.
2. Het betrokken account heeft een nieuw wachtwoord en alle afhankelijke services werken.
3. Er draait een standaardcontrole (kwartaal) die opnieuw naar `cpassword` zoekt.

## Waarschuwingen

> [!WAARSCHUWING] Ontsleutel gevonden wachtwoorden niet "om te testen". Behandel ze als gelekt en wijzig ze; deel het zoekresultaat alleen met de verantwoordelijke beheerders.

---
id: windows-schannel-tls-versies-cipher-suites-beoordelen
title: TLS-versies en cipher suites op Windows beoordelen (SCHANNEL)
category: security
subcategory: Windows, AD en identiteit
description: Controleren welke TLS-protocollen en cipher suites een Windows-systeem aanbiedt, hoe je oude versies gecontroleerd uitschakelt en welke applicaties daarbij kunnen breken.
kind: procedure
platform: Windows 10/11, Windows Server 2016+
version: Standaardwaarden voor TLS 1.0 en 1.1 verschillen per Windows-versie; controleer per systeem
difficulty: gevorderd
tech: [Windows, SCHANNEL, TLS, PowerShell, Register]
tags: [tls, schannel, tls 1.0, tls 1.1, tls 1.2, tls 1.3, cipher suite, get-tlscipher suite, disable-tlscipher suite, registry, protocols, enabled, disabledbydefault, iis crypto, nartac, ssl, ssl labs, strong crypto, dotnet, schusestrongcrypto]
wp: [B1-K1-W2, B1-K2-W1]
related: [tls-certificaatverlenging-levenscyclus, windows-smb-signing-encryptie-ntlm-hardening, ldap-signing-channel-binding-voorbereiden, cis-benchmarks-security-baselines, certificaat-ssl-fouten-diagnosepad, windows-gpo-security-baseline-hardening]
rights: Lezen kan als gewone gebruiker; wijzigen vraagt lokale beheerder en meestal een herstart
status: official
errorcodes: []
source: Microsoft Learn - Transport Layer Security (TLS) registry settings (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows-server/security/tls/tls-registry-settings | official | 2026-12-02
source: Microsoft Learn - TLS cmdlets (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/tls/ | official | 2026-12-02
---
## Doel

De Windows-beveiligingsprovider **Schannel** bepaalt welke TLS-versies en cipher suites een server of client gebruikt voor IIS, RDP, LDAPS, SQL Server en meer. Dit artikel laat zien hoe je de huidige staat leest, hoe je oude protocollen uitschakelt met de bekende registersleutels en hoe je voorkomt dat je een applicatie laat breken.

## Wanneer gebruik je dit?

- Een securityscan meldt TLS 1.0 of 1.1 of zwakke cipher suites.
- Je moet voldoen aan een eis zoals minimaal TLS 1.2.
- Een applicatie kan niet meer verbinden na een verharding en je zoekt de oorzaak.

## Lezen (veilig)

Welke cipher suites staan ingeschakeld, in volgorde van voorkeur:

```powershell safe
Get-TlsCipherSuite | Select-Object Name, Protocols, Exchange, Cipher, Hash | Format-Table -AutoSize
```

Protocolinstellingen die expliciet in het register staan:

```powershell safe
$basis = 'HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols'
Get-ChildItem $basis -ErrorAction SilentlyContinue | ForEach-Object {
    $naam = $_.PSChildName
    Get-ChildItem $_.PSPath -ErrorAction SilentlyContinue | ForEach-Object {
        $p = Get-ItemProperty $_.PSPath
        [pscustomobject]@{ Protocol = $naam; Rol = $_.PSChildName; Enabled = $p.Enabled; DisabledByDefault = $p.DisabledByDefault }
    }
}
```

Geen uitvoer betekent dat er niets expliciet is ingesteld en de Windows-standaard geldt.

## Wijzigen (change)

Een protocol voor de serverrol uitschakelen gebeurt met twee DWORD-waarden onder de sleutel van het protocol. Voorbeeld voor TLS 1.0 als server:

```powershell change admin
$pad = 'HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\TLS 1.0\Server'
New-Item -Path $pad -Force | Out-Null
New-ItemProperty -Path $pad -Name 'Enabled' -Value 0 -PropertyType DWORD -Force | Out-Null
New-ItemProperty -Path $pad -Name 'DisabledByDefault' -Value 1 -PropertyType DWORD -Force | Out-Null
```

Een herstart is nodig voordat de wijziging overal geldt. Terugdraaien: `Enabled` op 1 of de sleutel verwijderen.

Een cipher suite uitschakelen (alleen als je zeker weet dat niets die nodig heeft):

```powershell change admin
Disable-TlsCipherSuite -Name 'TLS_RSA_WITH_3DES_EDE_CBC_SHA'
```

## Parameters en waarden

| Instelling | Betekenis |
| --- | --- |
| `Enabled` = 0 | Protocol niet gebruiken |
| `DisabledByDefault` = 1 | Protocol niet standaard aanbieden |
| Server en Client | Aparte sleutels; client en server van dezelfde machine kunnen verschillen |
| Herstart | Vaak nodig voor volledige werking |

## Voorbeeld

Een scan meldt TLS 1.0 op `web01`. Aanpak: eerst inventariseren welke clients er nog mee verbinden (IIS-logs, netwerkcapture of de Schannel-events in het System-logboek), apps van de leverancier laten bijwerken, TLS 1.0 uitschakelen buiten kantooruren met een terugdraaiplan, daarna de scan herhalen.

## Veelvoorkomende fouten

- **Zonder inventarisatie uitschakelen.** Oude clients, printers, scanners en databasekoppelingen breken zonder duidelijke fout.
- **Client en server door elkaar halen.** De rol bepaalt welke verbindingen worden geraakt.
- **.NET-toepassingen vergeten.** Oude .NET-versies gebruiken eigen instellingen (bijvoorbeeld `SchUseStrongCrypto`) en kunnen TLS 1.2 niet gebruiken zonder aanpassing.
- **Handmatig op meerdere servers.** Gebruik een GPO of configuratiebeheer zodat de instellingen gelijk blijven.

## Controle achteraf

1. Een scan of testverbinding toont alleen de gewenste protocollen.
2. Applicaties die er voorheen mee verbonden werken nog; test ze één voor één.
3. De wijziging staat in de wijzigingsregistratie, met een bewijs van de terugdraaiactie.

> [!VERIFIEER] Welke protocollen op welke Windows-versie standaard aan staan verandert met updates. Controleer dat voor jouw versie in de Microsoft-documentatie voordat je een standaardwaarde aanneemt.

## Waarschuwingen

> [!WAARSCHUWING] Het uitschakelen van protocollen op een domeincontroller of RDP-server kan beheertoegang verbreken. Test eerst op een niet-productiesysteem en houd een alternatieve toegang (console) beschikbaar.

---
id: security-eventlog-grootte-bewaartijd-wevtutil
title: Security-logboek groot genoeg maken - grootte en bewaartijd instellen
category: security
subcategory: Windows, AD en identiteit
description: Controleren hoeveel gebeurtenissen het Windows Security-logboek vasthoudt, grootte en overschrijfgedrag instellen met wevtutil of groepsbeleid, en berekenen hoe lang je terug kunt kijken.
kind: procedure
platform: Windows 10/11, Windows Server 2016+
version: Standaardgrootte verschilt per Windows-versie; controleer met Get-WinEvent -ListLog
difficulty: gemiddeld
tech: [Windows, PowerShell, wevtutil, Groepsbeleid]
tags: [security log, security-logboek, logboek grootte, maximum log size, wevtutil sl, retention, bewaartijd, overschrijven, circular, logmode, get-winevent listlog, 1102, auditlog, forensisch, domeincontroller, event log service]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W1]
related: [event-viewer-get-winevent-wevtutil, windows-auditbeleid-auditpol-4688, windows-eventlog-analyse-group-object, logbeheer-siem-concept, windows-event-forwarding-operation, event-1102-4719-logwissing-auditwijziging]
rights: Lezen van de logconfiguratie kan als beheerder; wijzigen vraagt verhoogde rechten
status: official
errorcodes: []
source: Microsoft Learn - wevtutil (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/wevtutil | official | 2026-12-02
---
## Doel

Het Security-logboek is vaak klein ingesteld en wordt overschreven in uren of dagen, vooral op een domeincontroller of terminalserver. Daardoor ontbreekt bewijs wanneer je het nodig hebt. Dit artikel laat zien hoe je de huidige situatie meet en een passende grootte kiest.

## Wanneer gebruik je dit?

- Je wilt een incident van vorige week onderzoeken en het log begint pas gisteren.
- Je zet extra auditcategorieën aan (bijvoorbeeld procescreatie) en verwacht meer volume.
- Je stelt de standaard voor nieuwe servers vast.

## Meten

Huidige grootte, modus, aantal events en oudste event van het Security-logboek:

```powershell safe admin
$log = Get-WinEvent -ListLog Security
$oudste = (Get-WinEvent -LogName Security -Oldest -MaxEvents 1).TimeCreated
[pscustomobject]@{
    MaxGrootteMB = [math]::Round($log.MaximumSizeInBytes / 1MB)
    Gebruikt     = $log.RecordCount
    Modus        = $log.LogMode
    OudsteEvent  = $oudste
    DagenTerug   = [math]::Round(((Get-Date) - $oudste).TotalDays, 1)
}
```

Dezelfde gegevens via wevtutil:

```cmd safe admin
wevtutil gl Security
```

## Instellen

Maximumgrootte instellen op 512 MB (waarde in bytes; 512 x 1024 x 1024):

```cmd change admin
wevtutil sl Security /ms:536870912
```

Voor beheer op schaal gebruik je groepsbeleid: Computer Configuration > Administrative Templates > Windows Components > Event Log Service > Security > **Specify the maximum log file size (KB)**. Op domeincontrollers is een apart beleid voor de OU Domain Controllers gebruikelijk.

## Rekenvoorbeeld voor een grootte

1. Meet het aantal events per dag: neem het aantal events in het oudste-tot-nu-bereik en deel dit door het aantal dagen.
2. Meet de gemiddelde eventgrootte: `MaximumSizeInBytes` gedeeld door `RecordCount` op een vol log geeft een goede schatting.
3. Doel: minimaal 30 tot 90 dagen op de machine zelf, of kortere termijn als de events direct naar een centrale logserver gaan.

## Parameters

| Optie | Betekenis |
| --- | --- |
| `/ms:<bytes>` | Maximale logbestandsgrootte |
| `/rt:true` of `/rt:false` | Behoud gebeurtenissen (niet overschrijven) of laat overschrijven toe |
| `/ab:true` of `/ab:false` | Archiveer het log automatisch bij vol |
| `gl` | Toon de configuratie van een log |
| `sl` | Wijzig de configuratie |

## Voorbeeld

Een domeincontroller overschrijft het Security-logboek na 6 uur. Meting toont 20 MB en `DagenTerug` van 0,3. Voorstel: 1 GB groot maken via GPO op de OU Domain Controllers en parallel de logs doorsturen naar de SIEM. Na een week toont de meting 4 dagen terug; de grootte blijft staan en het monitorinstrument krijgt een melding bij minder dan 3 dagen.

## Veelvoorkomende fouten

- **Alleen vergroten, niet centraliseren.** Een aanvaller kan het lokale log wissen; zie `event-1102-4719-logwissing-auditwijziging`.
- **`/rt:true` zonder bewaking.** Het log kan vol raken en dan stoppen met schrijven of de server vertragen afhankelijk van het beleid.
- **Grootte in KB en bytes door elkaar.** `wevtutil` gebruikt bytes; GPO gebruikt KB.
- **Meting op een stille machine.** Meet op de drukste dag en op een DC.

## Controle achteraf

1. `wevtutil gl Security` toont de nieuwe maximale grootte.
2. Na enkele dagen groeit `DagenTerug` richting het doel.
3. Schijfruimte op de systeemschijf is voldoende; de logbestanden staan onder `%SystemRoot%\System32\winevt\Logs`.

## Waarschuwingen

> [!LET OP] Een heel groot logboek op een kleine systeemschijf kan die schijf laten volstromen. Controleer vrije ruimte of verplaats het log naar een eigen volume.

---
id: entra-security-defaults-versus-conditional-access
title: Entra security defaults of Conditional Access - welke kies je
category: security
subcategory: Windows, AD en identiteit
description: Vergelijking van security defaults en Conditional Access in Microsoft Entra ID, met een beslisregel op basis van licentie, omvang en eisen, en de stappen om veilig over te stappen.
kind: reference
platform: Microsoft Entra ID, Microsoft 365
version: Licenties en portalnamen veranderen regelmatig; controleer actuele voorwaarden
difficulty: gemiddeld
tech: [Microsoft Entra ID, Conditional Access, MFA]
tags: [security defaults, conditional access, entra id, azure ad, mfa, legacy authentication, beveiligingsstandaarden, p1, licentie, basis beveiliging, tenant, aanmelding, beheerders mfa, overstap]
wp: [B1-K1-W2, B1-K2-W1]
related: [entra-conditional-access-concept, mfa-authenticatie, entra-emergency-access-accounts, entra-id-pim-privileged-identity-management, mfa-authenticator-herstel-identiteitscontrole]
rights: Instellen vraagt een beheerdersrol zoals Security Administrator of Global Administrator in Entra
status: general
errorcodes: []
source: Microsoft Learn - Security defaults in Microsoft Entra ID (niet live gecontroleerd) | https://learn.microsoft.com/en-us/entra/fundamentals/security-defaults | official | 2026-12-02
source: Microsoft Learn - Conditional Access overview (niet live gecontroleerd) | https://learn.microsoft.com/en-us/entra/identity/conditional-access/overview | official | 2026-12-02
---
## Doel

Een tenant heeft een basisbeveiliging nodig: MFA voor beheerders en gebruikers, en geen oude verificatiemethoden. Microsoft biedt hiervoor twee routes: **security defaults** (een kant-en-klare set) en **Conditional Access** (eigen beleidsregels). Ze sluiten elkaar uit; dit artikel helpt je kiezen en over te stappen.

## Wanneer gebruik je dit?

- Je beheert een kleine tenant en vraagt je af of je Conditional Access echt nodig hebt.
- Een tenant met P1-licenties draait nog op security defaults en moet meer controle krijgen.
- Een audit vraagt hoe MFA wordt afgedwongen.

## Vergelijking

| Eigenschap | Security defaults | Conditional Access |
| --- | --- | --- |
| Licentie | Inbegrepen, geen extra kosten | Vraagt Entra ID P1 (of een pakket dat het bevat) |
| Instelbaar | Aan of uit, vrijwel niets configureerbaar | Per gebruiker, groep, app, apparaat, locatie en risico |
| MFA voor beheerders | Ja | Ja, naar eigen keuze |
| MFA voor alle gebruikers | Ja, via registratie | Naar eigen beleid |
| Uitzonderingen (break-glass, serviceaccounts) | Beperkt of geen | Wel mogelijk |
| Legacy-authenticatie blokkeren | Ja | Ja, met een beleid |
| Samen te gebruiken | Nee | Nee (eerst security defaults uitzetten) |

## Beslisregel

1. **Kleine tenant, geen P1, geen bijzondere eisen:** blijf op security defaults.
2. **Break-glass-account, serviceaccounts of apparaatseisen nodig:** Conditional Access.
3. **Eisen als alleen toegang vanaf beheerde apparaten of per land:** Conditional Access.
4. **Onzeker:** begin met security defaults en plan de overstap zodra een eis erom vraagt.

## Overstappen in stappen

1. Maak en test eerst **noodaccounts** (zie `entra-emergency-access-accounts`).
2. Bouw de Conditional Access-beleidsregels in de modus **Report-only** en controleer in de aanmeldlogs wie getroffen zou worden.
3. Schakel security defaults uit.
4. Zet de beleidsregels aan, eerst voor een pilotgroep en dan voor iedereen.
5. Documenteer de beslissing en de uitzonderingen.

> [!LET OP] Er zit een tijdsvenster tussen het uitzetten van security defaults en het aanzetten van Conditional Access. Doe die stappen kort na elkaar, buiten kantoortijd, met een tweede beheerder bij de hand.

## Commando's

Er is geen vast opdrachtregelcommando voor de keuze zelf; de status staat in het Entra-beheercentrum onder Identity > Overview > Properties > Manage security defaults. Voor een lijst van bestaande Conditional Access-beleidsregels kan Microsoft Graph PowerShell dienen:

```powershell safe
Connect-MgGraph -Scopes 'Policy.Read.All'
Get-MgIdentityConditionalAccessPolicy | Select-Object DisplayName, State
```

## Voorbeeld

Een kantoor van 40 medewerkers draait op security defaults. De directie wil dat alleen Nederlandse IP's toegang krijgen en dat de boekhoudkoppeling (een serviceaccount) niet om MFA vraagt. Beide eisen kunnen niet in security defaults. Plan: P1-licenties, twee noodaccounts, beleidsregels in report-only, uitrol per afdeling.

## Veelvoorkomende fouten

- **Geen noodaccount.** Bij een fout in beleid sluit je jezelf buiten.
- **Beide tegelijk proberen.** Security defaults moet uit zijn om Conditional Access te kunnen gebruiken.
- **Legacy-authenticatie vergeten.** Oude mailclients en scanners kunnen dan niet meer verbinden; inventariseer eerst.
- **Report-only overslaan.** Zo ontdek je pas achteraf wie buitengesloten wordt.

## Controle achteraf

1. Aanmeldlogs tonen MFA-eisen volgens het nieuwe beleid.
2. Noodaccounts zijn getest en uitgesloten waar nodig.
3. De wijziging staat vastgelegd met datum, uitvoerder en terugdraaiplan.

## Waarschuwingen

> [!WAARSCHUWING] Zet beleid dat toegang blokkeert nooit direct aan voor alle gebruikers zonder report-only-test en een werkend noodaccount.

---
id: event-1102-4719-logwissing-auditwijziging
title: Gewist logboek en gewijzigd auditbeleid opsporen - events 1102, 104 en 4719
category: security
subcategory: Windows, AD en identiteit
description: Het wissen van het Security-logboek en het uitzetten van audit-instellingen horen bij de eerste dingen die een aanvaller doet; zo detecteer en onderzoek je het met events 1102, 104 en 4719.
kind: troubleshooting
platform: Windows 10/11, Windows Server 2016+
version: Eventnummers gelden voor moderne Windows-versies; 4719 vraagt dat Audit Policy Change aan staat
difficulty: gemiddeld
tech: [Windows, PowerShell, Event Viewer, auditpol]
tags: [1102, 104, 4719, audit log cleared, logboek gewist, log wissen, auditbeleid gewijzigd, audit policy changed, anti-forensics, sporen wissen, wevtutil cl, clear-eventlog, tamper, detectie, siem, security log]
wp: [B1-K1-W1, B1-K2-W1]
related: [windows-auditbeleid-auditpol-4688, security-eventlog-grootte-bewaartijd-wevtutil, logbeheer-siem-concept, windows-eventlog-analyse-group-object, gecompromitteerd-account-afhandelen, bewijs-veiligstellen-forensisch]
rights: Het Security-logboek lezen vraagt lokale beheerrechten of lidmaatschap van Event Log Readers
status: official
errorcodes: []
source: Microsoft Learn - 1102(S) The audit log was cleared (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-1102 | official | 2026-12-02
source: Microsoft Learn - 4719(S) System audit policy was changed (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4719 | official | 2026-12-02
---
## Doel

Wie ongemerkt wil blijven, wist sporen of zet auditing uit. Windows schrijft daar zelf een melding over. Event **1102** in het Security-logboek betekent dat het Security-logboek is gewist. Event **104** (bron Microsoft-Windows-Eventlog in het System-logboek) meldt dat een ander logboek is gewist. Event **4719** meldt een wijziging van het systeemauditbeleid. Dit artikel laat zien hoe je ze vindt en beoordeelt.

## Wanneer gebruik je dit?

- Een server toont een gat in het Security-logboek en je wilt weten waarom.
- Je bouwt detectieregels voor je SIEM.
- Je onderzoekt een incident en wilt weten of iemand sporen heeft gewist.

## Events in een oogopslag

| Event | Logboek | Betekenis | Belangrijke velden |
| --- | --- | --- | --- |
| 1102 | Security | Security-logboek is gewist | Account dat het wiste, domein, Logon ID |
| 104 | System | Een ander logboek is gewist | Gebruiker en naam van het gewiste logboek |
| 4719 | Security | Systeemauditbeleid is gewijzigd | Subcategorie, oude en nieuwe waarde, account |

## Commando's

Zoeken naar gewiste logboeken in de laatste 30 dagen:

```powershell safe admin
$vanaf = (Get-Date).AddDays(-30)
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 1102; StartTime = $vanaf } -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 104; StartTime = $vanaf } -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Wijzigingen van het auditbeleid:

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4719; StartTime = (Get-Date).AddDays(-30) } -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Message | Format-List
```

Huidige instellingen van het auditbeleid:

```cmd safe admin
auditpol /get /category:*
```

## Onderzoeksstappen

1. Noteer het **account en tijdstip** uit het event.
2. Zoek in de uren eromheen naar 4624 (aanmelding) met dezelfde Logon ID om te zien waar het account vandaan kwam.
3. Vraag het account of de beheerder: was dit gepland (onderhoud, imaging, testserver)?
4. Is het niet verklaard: behandel de machine en het account als mogelijk gecompromitteerd en volg `gecompromitteerd-account-afhandelen`.
5. Kijk centraal (SIEM of forwarding) naar de events van vóór het wissen, want die zijn niet verloren als ze al waren doorgestuurd.

## Voorbeeld

Op `FS01` staat om 02:14 een 1102-event, gevolgd door een 4719 waarbij Process Creation van Success naar No Auditing is gezet, onder account `CONTOSO\adm-oud`. Dat account had volgens het rapport van de privileged-groepen al 8 maanden niet gewerkt. De SIEM heeft de events tot 02:13 nog. Actie: het account uitschakelen, sessies beëindigen, de machine isoleren, het SIEM-materiaal veiligstellen en onderzoeken welke aanmelding dit account vlak voor 02:14 gebruikte.

## Veelvoorkomende fouten

- **Alleen het lokale log bekijken.** Wist een aanvaller het, dan is het weg; stuur logs door vóór het misgaat.
- **1102 als storing zien.** Het wordt alleen geschreven bij een wisactie, bijvoorbeeld door `wevtutil cl` of Event Viewer.
- **Auditbeleid zonder Audit Policy Change.** Dan wordt 4719 zelf niet geschreven; controleer dat.
- **Geen terugrol van auditinstellingen.** Na een bevestigde wijziging moet de beleidsstand worden hersteld, het liefst via GPO die het beleid afdwingt.

## Controle achteraf

1. Een GPO of baseline zet auditing terug naar de verwachte staat en `auditpol /get` bevestigt dat.
2. De SIEM heeft een melding op 1102, 104 en 4719.
3. Het onderzoek en de conclusie zijn vastgelegd bij het incident.

> [!INFO] Een aanvaller met voldoende rechten kan logging ook stoppen door een service of agent te verstoren. 1102 is daarom een aanwijzing, geen volledige zekerheid.

## Waarschuwingen

> [!LET OP] Wis bij je eigen onderhoud nooit zonder noodzaak het Security-logboek; exporteer eerst en documenteer waarom, anders lijkt je actie op die van een aanvaller.

---
id: shadow-it-ontdekken-en-beheersen
title: Shadow IT ontdekken en beheersen - aanpak voor een kleine of middelgrote organisatie
category: security
subcategory: Windows, AD en identiteit
description: Wat shadow IT is, welke bronnen je gebruikt om onbekende cloudapps en apparaten te vinden, en hoe je gebruikers meeneemt in plaats van alles te blokkeren.
kind: concept
platform: Microsoft 365, Microsoft Entra ID, Windows 10/11
version: Concept; productnamen en portalen wijzigen regelmatig
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft 365, Defender, Netwerk]
tags: [shadow it, schaduw-it, onbekende apps, cloud apps, saas, oauth toestemming, ongeautoriseerde software, ongeautoriseerde apparaten, byod, dropbox, wetransfer, cloud discovery, cloud app security, firewall logs, dns logs, inventaris, gegevenslek, beleid]
wp: [B1-K1-W2, B1-K2-W1]
related: [entra-enterprise-app-permissies-beoordelen, cloud-bestandsdeling-toegang-review, cmdb-assetbeheer-onboarding-offboarding, zero-trust-netwerksegmentatie-microsegmentatie, edr-xdr-antivirus-detectie, kwetsbaarheden-scannen-nmap]
rights: Concept; de genoemde bronnen vragen leesrechten op logs en Entra-rapporten
status: general
errorcodes: []
source: Microsoft Learn - Microsoft Defender for Cloud Apps (niet live gecontroleerd) | https://learn.microsoft.com/en-us/defender-cloud-apps/ | general | 2026-12-02
---
## Doel

**Shadow IT** is alle IT die in gebruik is zonder dat de IT-afdeling het weet of heeft goedgekeurd: een gratis bestandsdeeldienst, een persoonlijke Dropbox, een niet-beheerde laptop, een app die met een Microsoft-account wordt gekoppeld. Het risico is vooral dat bedrijfsgegevens buiten beheer, back-up en logging terechtkomen.

## Wanneer gebruik je dit?

- Bij een securityscan of audit die vraagt om een overzicht van gebruikte clouddiensten.
- Na een datalek via een onbekende dienst.
- Bij de start van een beleid voor goedgekeurde apps.

## Bronnen om shadow IT te vinden

| Bron | Wat je ziet | Beperking |
| --- | --- | --- |
| Entra-toestemmingen voor apps (enterprise applications) | Apps waar gebruikers naartoe zijn gekoppeld met hun werkaccount | Alleen apps met Entra-aanmelding |
| Firewall- en proxylogs | Bezochte clouddiensten per gebruiker of apparaat | Versleuteld verkeer toont alleen domeinen |
| DNS-logs | Welke domeinen worden opgevraagd | Geen inhoud |
| Beheerde-apparatenlijst tegen netwerkscan | Apparaten die wel op het netwerk zitten maar niet beheerd zijn | Wifi-gasten en BYOD vragen aparte aanpak |
| Betalings- en inkoopgegevens | Abonnementen die via een creditcard lopen | Afhankelijk van de administratie |
| Gebruikersenquête | Wat mensen echt gebruiken en waarom | Vraagt vertrouwen |

## Aanpak in stappen

1. **Maak een lijst** van goedgekeurde diensten en wie eigenaar is.
2. **Verzamel** uit de bronnen hierboven wat er wél gebruikt wordt.
3. **Beoordeel risico** per dienst: welke gegevens staan erin, waar staat de leverancier, is er een verwerkersovereenkomst, is MFA mogelijk.
4. **Beslis per dienst**: goedkeuren (beheerd maken), een alternatief aanbieden of blokkeren.
5. **Maak het gebruikers makkelijk**: een goedgekeurd alternatief dat even gemakkelijk werkt voorkomt de meeste shadow IT.
6. **Herhaal** halfjaarlijks.

## Een startpunt in Entra

Een lijst van de enterprise-apps (service principals) die in de tenant bekend zijn, via Microsoft Graph PowerShell:

```powershell safe
Connect-MgGraph -Scopes 'Application.Read.All'
Get-MgServicePrincipal -All |
    Where-Object { $_.ServicePrincipalType -eq 'Application' } |
    Select-Object DisplayName, AppId, PublisherName |
    Sort-Object DisplayName
```

Interpretatie: veel apps zijn Microsoft zelf. Let op onbekende namen en een afwijkende uitgever. Zie `entra-enterprise-app-permissies-beoordelen` voor het beoordelen van de rechten die gebruikers hebben toegestaan.

## Voorbeeld

Uit de proxylogs blijkt dat een afdeling wekelijks grote bestanden naar een gratis overdrachtsdienst stuurt. Gesprek met de afdeling: klanten hebben bestanden van 3 GB nodig en de e-mail laat dat niet toe. Besluit: een goedgekeurde manier via de bestaande cloudopslag met een tijdelijke deellink, de ongewenste dienst op de proxy waarschuwen in plaats van blokkeren, en na een kwartaal opnieuw meten.

## Veelvoorkomende fouten

- **Alles meteen blokkeren.** Gebruikers zoeken een andere route die je nog minder ziet.
- **Alleen op technologie sturen.** Zonder een goed alternatief komt het terug.
- **Geen eigenaar per goedgekeurde dienst.** Niemand ruimt accounts van vertrokken medewerkers op.
- **Persoonsgegevens vergeten.** Een dienst met klantgegevens zonder verwerkersovereenkomst is een AVG-risico.

## Controle achteraf

1. De lijst met goedgekeurde diensten is actueel en heeft per dienst een eigenaar.
2. Nieuwe ontdekkingen komen binnen via een vast proces, niet via toeval.
3. De gebruikers weten waar ze een nieuwe dienst kunnen aanvragen.

## Waarschuwingen

> [!LET OP] Het analyseren van gebruikersgedrag raakt privacy. Stem het doel en de bewaartermijn van logs af met de functionaris gegevensbescherming en de ondernemingsraad.

---
id: usb-opslag-beleid-windows-gpo-intune
title: USB-opslag beperken op Windows - beleid kiezen en veilig invoeren
category: security
subcategory: Windows, AD en identiteit
description: De opties om USB-opslag op Windows-clients te beperken (alleen lezen, blokkeren, uitzonderingen) via groepsbeleid of Intune, met een stappenplan dat helpdeskproblemen voorkomt.
kind: procedure
platform: Windows 10/11 (Pro, Enterprise), Windows Server
version: Beleidsnamen volgen het Engelse groepsbeleid; Intune-namen veranderen regelmatig
difficulty: gemiddeld
tech: [Groepsbeleid, Intune, Windows, Defender]
tags: [usb, usb-opslag, removable storage, verwisselbare opslag, gpo, intune, deny write, deny read, device control, bitlocker to go, usb-stick, datalek, autorun, device installation restrictions, defender device control, beleid, uitzondering, usb blokkeren]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-gpo-security-baseline-hardening, intune-configuration-profiles-compliance-policies, windows-bitlocker-schijfversleuteling, opslagmedia-veilig-sanitizen-afvoeren, windows-usb-veilig-verwijderen, linux-hardening-usb-storage-module]
rights: Groepsbeleid of Intune-beheerrechten; testen op een pilotgroep
status: official
errorcodes: []
source: Microsoft Learn - Removable Storage Access policy settings (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/client-management/mdm/policy-csp-storage | general | 2026-12-02
source: Microsoft Learn - Windows security (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/ | general | 2026-12-02
---
## Doel

USB-sticks zijn handig en een bekende route voor datalekken en malware. Dit artikel helpt je een passend beleid te kiezen: van alleen-lezen tot volledig blokkeren, met uitzonderingen voor wie het echt nodig heeft.

## Wanneer gebruik je dit?

- Een audit of klant eist dat verwisselbare opslag wordt beperkt.
- Na een incident met gegevens op een verloren stick of met malware via USB.
- Bij het opstellen van een baseline voor nieuwe werkplekken.

## Beleidsopties

| Optie | Effect | Past bij |
| --- | --- | --- |
| Niets doen | Volledige toegang | Alleen als de andere maatregelen (versleuteling, DLP) goed zijn |
| Schrijven weigeren (alleen lezen) | Gegevens kunnen van een stick komen maar er niet op | Minder gegevensverlies, wel nog malwarerisico |
| Alles weigeren | Geen lees- of schrijftoegang | Beperkte werkplekken, kiosken |
| Apparaattoestemming per fabrikant of apparaat | Alleen goedgekeurde sticks | Strengere omgevingen, met extra beheer |
| Schrijven alleen met BitLocker To Go | Gegevens worden versleuteld | Compromis voor mobiele medewerkers |

## Groepsbeleid

Onder Computer Configuration > Administrative Templates > System > **Removable Storage Access** staan de instellingen:

- **Removable Disks: Deny read access**
- **Removable Disks: Deny write access**
- **All Removable Storage classes: Deny all access** (let op: ook andere apparaten zoals smartphones via MTP)

Onder Computer Configuration > Administrative Templates > Windows Components > BitLocker Drive Encryption > Removable Data Drives staat de instelling om schrijven op niet-versleutelde verwisselbare schijven te weigeren.

> [!INFO] Op de plek van de beleidsregels kunnen oudere en nieuwere Windows-versies een andere naam of plaats hebben. Controleer in de huidige ADMX-bestanden.

## Controle op een client (leesactie)

Zien wat het beleid op de client heeft ingesteld:

```cmd safe
gpresult /r /scope computer
```

Registerwaarden voor het weigeren van schrijven tonen (de sleutel verschijnt alleen als het beleid is toegepast):

```powershell safe
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices\{53f5630d-b6bf-11d0-94f2-00a0c91efb8b}' -ErrorAction SilentlyContinue
```

De GUID hierboven is de apparaatklasse voor verwisselbare schijven in het beleid; controleer de naam in de ADMX als de sleutel ontbreekt.

## Stappenplan

1. **Inventariseer** wie USB gebruikt en waarvoor (via een korte enquête of eventlogs).
2. **Kies** een niveau per groep: standaard alleen lezen, uitzonderingen met goedkeuring.
3. **Test** op een pilotgroep van de IT-afdeling.
4. **Maak een uitzonderingsprocedure** met duur en akkoord van de leidinggevende.
5. **Communiceer** vóór invoering: wat verandert er en waarom.
6. **Meet** hoe vaak de helpdesk uitzonderingen krijgt en pas aan.

## Voorbeeld

Een bedrijf kiest voor "schrijven weigeren" voor alle gebruikers, met een uitzondering voor de groep `GG-USB-Schrijven` (gedelegeerd aan twee medewerkers van de afdeling Techniek) die wel naar BitLocker To Go-sticks mogen schrijven. De GPO wordt eerst een week op de IT-afdeling toegepast. Een bevinding: printers en scanners die via USB-opslag werken, vallen ook onder het beleid en krijgen een eigen uitzondering.

## Veelvoorkomende fouten

- **Alles weigeren zonder test.** Telefoons, scanners en medische apparatuur kunnen in de klasse vallen.
- **Geen alternatief bieden.** Gebruikers gaan naar privé-cloud of mail; zie `shadow-it-ontdekken-en-beheersen`.
- **Beleid niet op de juiste OU.** Een Computer Configuration-instelling werkt niet als de GPO aan een gebruikers-OU hangt.
- **Alleen op sticks letten.** Cloudopslag en e-mail zijn even grote routes.

## Controle achteraf

1. Een testgebruiker kan niet schrijven (of lezen) conform het beleid en wel met een goedgekeurde uitzondering.
2. `gpresult` toont de GPO als toegepast.
3. De helpdeskmeldingen na invoering zijn geteld en afgehandeld.

## Waarschuwingen

> [!LET OP] Dit beleid beschermt tegen onzorgvuldig gebruik, niet tegen een gemotiveerde insider met beheerrechten. Combineer het met versleuteling, logging en het minimaliseren van lokale beheerrechten.

---
id: sspr-self-service-wachtwoordherstel-concept
title: Self-service wachtwoordherstel (SSPR) - concept en veilig inrichten
category: security
subcategory: Windows, AD en identiteit
description: Hoe SSPR in Microsoft Entra ID werkt, welke verificatiemethoden je kiest, hoe terugschrijven naar on-premises AD werkt en welke risico's je afdekt.
kind: concept
platform: Microsoft Entra ID, hybride AD met Entra Connect
version: Licenties en opties verschillen per variant; controleer actuele documentatie
difficulty: gemiddeld
tech: [Microsoft Entra ID, Entra Connect, Active Directory]
tags: [sspr, self-service password reset, wachtwoord resetten, zelf wachtwoord herstellen, password writeback, terugschrijven, registratie, authenticatiemethoden, helpdesk, wachtwoord vergeten, combined registration, wachtwoordbeleid, beheerders, mfa, entra connect, hybride]
wp: [B1-K1-W2, B1-K2-W1]
related: [entra-connect-hybrid-identity-concept, mfa-authenticatie, mfa-authenticator-herstel-identiteitscontrole, entra-conditional-access-concept, wachtwoordbeleid-laps, ad-account-lockout-diagnose]
rights: Instellen vraagt een beheerdersrol zoals Authentication Policy Administrator of Global Administrator
status: general
errorcodes: []
source: Microsoft Learn - Self-service password reset in Microsoft Entra ID (niet live gecontroleerd) | https://learn.microsoft.com/en-us/entra/identity/authentication/concept-sspr-howitworks | official | 2026-12-02
---
## Doel

Met **self-service wachtwoordherstel (SSPR)** kunnen gebruikers zelf een vergeten of geblokkeerd wachtwoord resetten na identiteitsverificatie, zonder helpdesk. Dat bespaart tijd en vermindert de kans dat een medewerker van de helpdesk wordt overgehaald een account te resetten voor iemand die zich voordoet als de eigenaar.

## Wanneer gebruik je dit?

- De helpdesk besteedt veel tijd aan wachtwoordresets.
- Je wilt dat een gebruiker buiten kantoor een wachtwoord kan herstellen.
- Je bent bezig met een hybride omgeving en vraagt je af of een nieuw wachtwoord ook on-premises moet gelden.

## Hoe het werkt

1. De gebruiker kiest op de aanmeldpagina voor "Wachtwoord vergeten".
2. De gebruiker bewijst zijn identiteit met een of twee **verificatiemethoden** die hij eerder heeft geregistreerd (Authenticator-app, telefoon, e-mail, andere methoden volgens beleid).
3. De gebruiker kiest een nieuw wachtwoord dat aan het beleid voldoet.
4. In een hybride omgeving schrijft **password writeback** het nieuwe wachtwoord terug naar het on-premises AD, zodat het overal werkt.

## Ontwerpkeuzes

| Keuze | Opties | Advies |
| --- | --- | --- |
| Wie mag SSPR gebruiken | Alle gebruikers, een groep, niemand | Begin met een pilotgroep |
| Aantal methoden | Eén of twee | Twee voor gevoelige rollen |
| Welke methoden | App, telefoon, e-mail, vragen | Vragen en e-mail zijn zwak; bij voorkeur app of FIDO2 |
| Registratie | Zelf, gecombineerd met MFA | Combineer met MFA-registratie |
| Password writeback | Aan of uit | Aan voor hybride, anders blijft het on-premises wachtwoord oud |
| Beheerders | Strengere regels | Beheerders hebben standaard een sterker beleid |

## Wat je moet voorbereiden

- **Registratiecampagne**: gebruikers moeten hun methoden registreren voordat ze ze nodig hebben.
- **Writeback**: in een hybride omgeving moeten Entra Connect en de rechten van de synchronisatieaccount ondersteunen dat wachtwoorden worden teruggeschreven.
- **Helpdeskproces**: wat doet de helpdesk als iemand niet is geregistreerd? Zie `mfa-authenticator-herstel-identiteitscontrole` voor een veilige identiteitscontrole.
- **Monitoring**: reset-activiteit staat in de Entra-auditlogs; controleer op uitschieters.

## Voorbeeld

Een organisatie met 300 medewerkers en een hybride AD zet SSPR eerst aan voor de IT-afdeling. De gebruikers registreren de Authenticator-app. Password writeback wordt in Entra Connect ingeschakeld. Na twee weken zonder problemen volgt de uitrol per afdeling, begeleid door een instructie van één pagina. Het aantal wachtwoordtickets daalt met ongeveer de helft; de resterende tickets betreffen gebruikers zonder registratie.

## Veelvoorkomende fouten

- **Geen writeback in een hybride omgeving.** Het nieuwe wachtwoord werkt in Microsoft 365 maar niet op de pc of in het on-premises netwerk.
- **Zwakke methoden toestaan.** Beveiligingsvragen zijn raadbaar.
- **Niet registreren vóór het nodig is.** SSPR werkt alleen voor wie al geregistreerd is.
- **SSPR en lockout door elkaar halen.** Een geblokkeerd account kan na reset nog door het on-premises lockoutbeleid geblokkeerd zijn; zie `ad-account-lockout-diagnose`.

## Controle achteraf

1. Een testgebruiker kan een wachtwoord resetten en meldt zich daarna aan op een domein-pc.
2. De auditlog toont de reset met tijdstip en methode.
3. Het aantal helpdesktickets voor wachtwoorden is gemeten voor en na invoering.

## Waarschuwingen

> [!LET OP] SSPR verplaatst het risico van de helpdesk naar de registratiemethoden. Zonder sterke methoden en MFA op de registratie kan iemand met een gestolen e-mailaccount wachtwoorden resetten.

---
id: entra-gasttoegang-b2b-beheren-reviewen
title: Gastaccounts in Microsoft Entra beheren en periodiek reviewen
category: security
subcategory: Windows, AD en identiteit
description: Wat B2B-gasten zijn, welke instellingen de toegang van externen bepalen en hoe je gastaccounts periodiek controleert en opruimt.
kind: procedure
platform: Microsoft Entra ID, Microsoft 365, Microsoft Teams
version: Portalnamen en instellingen veranderen regelmatig; controleer ze in de huidige portal
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Graph PowerShell, Teams]
tags: [gast, gastaccount, guest, b2b, extern, externe samenwerking, usertype guest, uitnodiging, access review, toegangsreview, teams gasten, sharepoint gasten, external collaboration settings, inactieve gasten, opschonen, guest invite, tenant]
wp: [B1-K1-W2, B1-K2-W1]
related: [cloud-bestandsdeling-toegang-review, externe-leverancier-toegang-onboarding, entra-conditional-access-concept, entra-enterprise-app-permissies-beoordelen, offboarding-security-checklist-windows-entra, entra-id-gebruikers-groepen-graph]
rights: Lezen kan met rollen als Global Reader of Directory Reader; opruimen vraagt User Administrator of hoger
status: official
errorcodes: []
source: Microsoft Learn - B2B collaboration overview (niet live gecontroleerd) | https://learn.microsoft.com/en-us/entra/external-id/what-is-b2b | official | 2026-12-02
source: Microsoft Learn - Get-MgUser (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/microsoft.graph.users/get-mguser | official | 2026-12-02
---
## Doel

Een **gast** in Entra is een externe gebruiker die je tenant uitnodigt voor samenwerking: een klant in een Teams-kanaal, een leverancier in een SharePoint-site. Het account zelf staat in je tenant met `UserType = Guest`. Zonder beheer groeit het aantal gasten en blijft toegang bestaan lang nadat het project is afgelopen.

## Wanneer gebruik je dit?

- Elk kwartaal als vaste controle op externe toegang.
- Na afloop van een project met externe partners.
- Wanneer een audit vraagt wie van buiten toegang heeft tot bedrijfsgegevens.

## Instellingen die de toegang bepalen

| Instelling | Waar | Waarom belangrijk |
| --- | --- | --- |
| Wie mag gasten uitnodigen | External collaboration settings | Beperk tot beheerders of een rol |
| Gastrechten in de directory | External collaboration settings | Beperkte toegang is het veiligst |
| Domeinen toestaan of blokkeren | Collaboration restrictions | Alleen bekende partnerdomeinen |
| MFA voor gasten | Conditional Access | Gasten moeten MFA doen |
| Gasten in Teams en SharePoint | Teams- en SharePoint-beheer | Dat laatste bepaalt wat ze zien en delen |
| Toegangsreviews | Identity Governance | Vraagt om periodieke bevestiging |

## Commando's

Alle gastaccounts met aanmaakdatum en laatste aanmelding (leesactie; de laatste aanmelding is een eigenschap die bijgewerkt wordt als de gast inlogt):

```powershell safe
Connect-MgGraph -Scopes 'User.Read.All','AuditLog.Read.All'
Get-MgUser -Filter "userType eq 'Guest'" -All -Property DisplayName,Mail,CreatedDateTime,SignInActivity,ExternalUserState |
    Select-Object DisplayName, Mail, CreatedDateTime, ExternalUserState,
        @{n='LaatsteAanmelding';e={ $_.SignInActivity.LastSignInDateTime }} |
    Sort-Object CreatedDateTime
```

Gasten die de uitnodiging nooit hebben geaccepteerd:

```powershell safe
Get-MgUser -Filter "userType eq 'Guest' and externalUserState eq 'PendingAcceptance'" -All -Property DisplayName,Mail,CreatedDateTime |
    Select-Object DisplayName, Mail, CreatedDateTime
```

Een gast verwijderen na akkoord van de eigenaar:

```powershell danger
Remove-MgUser -UserId 'gast.id-uit-het-rapport'
```

De waarde is het object-id uit het rapport hierboven; er is geen terugdraaiknop zonder herstellen uit de prullenbak van de directory.

## Reviewprocedure

1. Exporteer de gastenlijst met aanmaakdatum en laatste aanmelding.
2. Voeg een **eigenaar** toe: wie heeft deze gast uitgenodigd en waarom?
3. Verstuur de lijst aan eigenaren met de vraag om akkoord of verwijdering.
4. Verwijder gasten zonder akkoord of zonder aanmelding sinds bijvoorbeeld 90 dagen.
5. Bewaar het resultaat voor de audit.

## Voorbeeld

Een rapport toont 142 gasten, waarvan 37 nooit de uitnodiging hebben geaccepteerd en 21 langer dan 6 maanden niet zijn aangemeld. De projectleiders krijgen een lijst per project. Na twee weken zijn 45 accounts verwijderd. De tenant wordt ingesteld op "gasten mogen alleen via beheerders worden uitgenodigd" en een toegangsreview van drie maanden wordt gepland.

## Veelvoorkomende fouten

- **Geen eigenaar per gast.** Niemand voelt zich verantwoordelijk.
- **Alleen het account verwijderen, niet de toegang tot gedeelde sites.** Controleer ook of directe deellinks nog werken.
- **Gasten zonder MFA.** Voeg ze toe aan een Conditional Access-beleid.
- **Laatste aanmelding zonder licentie lezen.** De sign-in-activiteit vraagt een geschikte licentie; controleer of het veld leeg is of ontbreekt.

## Controle achteraf

1. Het aantal gasten is gedaald en de rest heeft een eigenaar.
2. Een testgast heeft alleen toegang tot wat verwacht is.
3. De volgende review staat in de agenda.

## Waarschuwingen

> [!LET OP] Verwijder gasten niet in één keer op basis van een filter. Een samenwerking kan afhankelijk zijn van het account. Vraag eerst de eigenaar en bewaar een export.

---
id: offboarding-security-checklist-windows-entra
title: Offboarding van een medewerker - securitychecklist voor AD, Entra en Windows
category: security
subcategory: Windows, AD en identiteit
description: Een volgorde-gebonden checklist voor het veilig beëindigen van toegang bij vertrek: account, sessies, tokens, MFA, apparaten, gedeelde bronnen en bewijs voor de audit.
kind: procedure
platform: Active Directory, Microsoft Entra ID, Microsoft 365, Windows 10/11
version: Cmdlets uit ActiveDirectory en Microsoft Graph PowerShell; controleer de scopes die je tenant vraagt
difficulty: gemiddeld
tech: [PowerShell, Active Directory, Microsoft Entra ID, Intune]
tags: [offboarding, uit dienst, vertrek medewerker, account uitschakelen, disable-adaccount, revoke sessions, revoke-mgusersession, tokens intrekken, mfa-methoden, apparaten, intune, bitlocker, mailbox, doorsturen, licenties, checklist, leaver, verwijderen, bewaartermijn]
wp: [B1-K1-W2, B1-K2-W1]
related: [cmdb-assetbeheer-onboarding-offboarding, gecompromitteerd-account-afhandelen, entra-gasttoegang-b2b-beheren-reviewen, serviceaccounts-eigenaarschap-levenscyclus, privileged-groepen-audit-domain-admins-powershell, exchange-mailbox-forwarding-rule-audit]
rights: Vraagt rechten op AD-accounts, Entra-gebruikers en Intune-apparaten; voer bij voorkeur uit onder een goedgekeurd wijzigingsverzoek
status: official
errorcodes: []
source: Microsoft Learn - Revoke-MgUserSignInSession (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/microsoft.graph.users.actions/revoke-mguserssigninsession | official | 2026-12-02
source: Microsoft Learn - Disable-ADAccount (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/activedirectory/disable-adaccount | official | 2026-12-02
---
## Doel

Bij een vertrek moet alle toegang van een medewerker ophouden op het afgesproken moment, zonder dat bedrijfsgegevens verloren gaan. Dit artikel is een uitvoerbare checklist, met de volgorde waarin dingen gebeuren en de bewijzen die je bewaart. De HR- en servicedeskkant staat in `cmdb-assetbeheer-onboarding-offboarding`.

## Wanneer gebruik je dit?

- Bij elk reguliere vertrek en bij een gedwongen vertrek (sneller, zonder aankondiging).
- Voor een tijdelijke medewerker, stagiair of inhuurkracht waarvan het contract afloopt.
- Als de basis voor een geautomatiseerde leaver-workflow.

## Checklist, in volgorde

| Stap | Wat | Opmerking |
| --- | --- | --- |
| 1 | Vertrekmoment en uitvoerder vastleggen | Wijzigingsverzoek of HR-ticket |
| 2 | Mailbox- en bestandsoverdracht regelen | Vóór uitschakelen afspreken wat eigenaar krijgt |
| 3 | Account uitschakelen (AD en Entra) | Niet meteen verwijderen |
| 4 | Sessies en tokens intrekken | Anders blijven bestaande sessies actief |
| 5 | MFA-methoden en wachtwoord resetten | Voorkomt hergebruik |
| 6 | Apparaten innemen of op afstand beheren | Intune, BitLocker, mobiele apparaten |
| 7 | Groepen, rollen en applicaties opschonen | Let op beheerdersrollen |
| 8 | Gedeelde bronnen en delen met extern controleren | Deellinks en gedeelde mailboxen |
| 9 | Licenties vrijgeven na de bewaartermijn | Mailbox kan bewaard moeten blijven |
| 10 | Bewijs bewaren | Wie, wat, wanneer |

## Commando's

Het on-premises account uitschakelen en de omschrijving aanvullen met de reden en datum:

```powershell change
Import-Module ActiveDirectory
$user = 'jdevries'
Disable-ADAccount -Identity $user
Set-ADUser -Identity $user -Description "Uit dienst 2026-12-31 - ticket CHG-1042"
```

De Microsoft Entra-sessies en vernieuwingstokens intrekken, zodat actieve sessies stoppen:

```powershell change
Connect-MgGraph -Scopes 'User.ReadWrite.All'
Revoke-MgUserSignInSession -UserId 'jdevries@contoso.com'
```

Controleren welke groepen het account nog heeft (om te beoordelen wat er opgeruimd moet worden):

```powershell safe
Get-ADPrincipalGroupMembership -Identity 'jdevries' | Select-Object Name | Sort-Object Name
```

Bekijk de apparaten die aan de gebruiker gekoppeld zijn in Entra:

```powershell safe
Get-MgUserRegisteredDevice -UserId 'jdevries@contoso.com' | Select-Object Id, @{n='Naam';e={ $_.AdditionalProperties.displayName }}
```

## Aandachtspunten

- **Gedwongen vertrek**: schakel eerst het account uit en trek sessies in, daarna het gesprek. De volgorde voorkomt dat iemand nog gegevens kopieert.
- **Beheerders**: kijk naar sleutels, serviceaccounts en geplande taken onder hun account. Zie `privileged-groepen-audit-domain-admins-powershell`.
- **Persoonlijke tokens en app-wachtwoorden**: deze kunnen buiten sessies om blijven werken; trek ze in waar het kan.
- **Doorsturing**: stel alleen intern doorsturen in en controleer op externe regels, zie `exchange-mailbox-forwarding-rule-audit`.
- **Verwijderen**: schakel pas na de afgesproken bewaartermijn definitief uit of verwijder.

## Voorbeeld

Jeroen de Vries verlaat het bedrijf op 31 december om 17:00. De teamleider krijgt zijn mailbox gedeeld, zijn OneDrive wordt aan de leidinggevende overgedragen. Om 17:05 voert de beheerder de commando's uit, de laptop wordt ingeleverd en in Intune als "uit dienst" gemarkeerd, de BitLocker-herstelsleutel blijft bewaard. Het ticket bevat de uitvoer van de commando's als bewijs. Na 30 dagen volgt de definitieve verwijdering van het account volgens het bewaarbeleid.

## Veelvoorkomende fouten

- **Alleen AD uitschakelen.** In een hybride omgeving blijven Entra-sessies en tokens nog een tijd werken; trek ze in.
- **Direct verwijderen.** Dan verlies je de mailbox en bestanden en kun je geen onderzoek doen.
- **Beheerdersrollen vergeten.** Rollen in Entra of lokale groepen blijven soms staan bij hergebruik van de naam.
- **Geen overdracht van eigendom.** Gedeelde bestanden en teams raken zonder eigenaar.

## Controle achteraf

1. Aanmelden met het account lukt niet meer (test met een afgesproken methode).
2. De apparaten zijn ingeleverd of op afstand beheerd.
3. Het account staat in geen enkele beheerdersgroep of rol meer.
4. Het ticket bevat tijdstip, uitvoerder en bewijs.

## Waarschuwingen

> [!LET OP] Verwijder een account of mailbox nooit zonder te weten of er een wettelijke of afgesproken bewaarplicht geldt. Overleg met HR en de functionaris gegevensbescherming.

---
id: security-scorecard-windows-omgeving-sjabloon
title: Security-scorecard voor een Windows-omgeving - sjabloon met meetpunten
category: security
subcategory: Windows, AD en identiteit
description: Een invulbaar sjabloon met 20 meetpunten voor AD, Windows-clients, servers en identiteit, met een score per domein en een opvolgplan voor wat laag scoort.
kind: template
platform: Windows 10/11, Windows Server 2016+, Active Directory, Microsoft Entra ID
version: Sjabloon; pas drempels en meetpunten aan op de eigen omgeving
difficulty: gemiddeld
tech: [PowerShell, Active Directory, Microsoft Entra ID, Intune]
tags: [scorecard, security scorecard, meetpunten, kpi, volwassenheid, maturity, hardening score, rapportage, windows omgeving, kwartaalrapport, risico, baseline, dashboard, audit, rapport aan management, ad-hygiëne, endpoint]
wp: [B1-K1-W2, B1-K2-W1]
related: [cis-benchmarks-security-baselines, windows-gpo-security-baseline-hardening, privileged-groepen-audit-domain-admins-powershell, wachtwoordbeleid-laps, ntlm-gebruik-auditen-uitfaseren, entra-conditional-access-concept, security-edr-sensor-gezondheid-controleren]
rights: Voor het verzamelen van de cijfers zijn leesrechten op AD, Entra en eindpuntbeheer nodig
status: practice
errorcodes: []
source: CIS Controls (niet live gecontroleerd) | https://www.cisecurity.org/controls | general | 2026-12-02
source: Microsoft Learn - Windows security (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/ | general | 2026-12-02
---
## Doel

Een **scorecard** zet de securitystatus van je Windows-omgeving op één pagina: per domein een paar meetbare punten, een score en een trend. Het is geen certificering maar een stuurmiddel om elk kwartaal te zien wat beter of slechter wordt en waar je aandacht aan geeft.

## Wanneer gebruik je dit?

- Elk kwartaal als vast rapport aan management of klant.
- Bij de overname van een omgeving om een nulmeting te krijgen.
- Bij het plannen van het securityjaar: zwakke domeinen krijgen prioriteit.

## Hoe je scoort

Per meetpunt: **2** = voldoet, **1** = gedeeltelijk, **0** = voldoet niet of onbekend. Een onbekend punt telt als 0: wie het niet meet, kan het niet aantonen. Het domeinscore is de som gedeeld door het maximum, als percentage.

## Sjabloon

| Nr | Domein | Meetpunt | Bron voor het cijfer | Score (0-2) |
| --- | --- | --- | --- | --- |
| 1 | Identiteit | Alle beheerders gebruiken apart beheeraccount | Privileged-groepenrapport | |
| 2 | Identiteit | Domain Admins heeft minder dan 5 leden | Privileged-groepenrapport | |
| 3 | Identiteit | MFA aan voor alle gebruikers en beheerders | Entra-beleid en registratierapport | |
| 4 | Identiteit | Legacy-authenticatie geblokkeerd | Conditional Access | |
| 5 | Identiteit | Noodaccounts aanwezig en getest | Noodaccountregister | |
| 6 | AD | Aantal accounts met wachtwoord nooit verlopen is bekend en verklaard | AD-rapport | |
| 7 | AD | Inactieve accounts ouder dan 90 dagen worden maandelijks opgeruimd | AD-rapport | |
| 8 | AD | LAPS actief op werkstations en servers | LAPS-rapport | |
| 9 | AD | NTLM-gebruik is gemeten en neemt af | NTLM-audit | |
| 10 | Clients | BitLocker aan op alle laptops | Intune of manage-bde | |
| 11 | Clients | Secure Boot en TPM aanwezig | Intune-rapport | |
| 12 | Clients | Defender actief en actueel | Defender-portal | |
| 13 | Clients | Patches binnen 30 dagen geïnstalleerd | Update-rapport | |
| 14 | Servers | RDP alleen via beheernetwerk en met NLA | Firewall en beleid | |
| 15 | Servers | Print Spooler uit op DC's | Controle op DC's | |
| 16 | Servers | Security-logboek groot genoeg en gecentraliseerd | Logbeheer | |
| 17 | Servers | SMB-signing en SMBv1 uit | SMB-beleid | |
| 18 | Proces | Offboarding binnen 1 werkdag | Ticketdata | |
| 19 | Proces | Hersteltest van back-up in het laatste half jaar | Testrapport | |
| 20 | Proces | Securitywijzigingen hebben een wijzigingsverzoek | Wijzigingsregister | |

## Eenvoudige score berekenen

Als je de scores in een CSV zet (kolommen `Domein` en `Score`), geeft PowerShell het resultaat per domein:

```powershell safe
Import-Csv 'C:\Rapporten\scorecard-2026-Q4.csv' |
    Group-Object Domein |
    ForEach-Object {
        $som = ($_.Group | Measure-Object -Property Score -Sum).Sum
        $max = $_.Count * 2
        [pscustomobject]@{ Domein = $_.Name; Punten = "$som/$max"; Percentage = [math]::Round(100 * $som / $max) }
    } | Sort-Object Percentage
```

## Voorbeeld

Een nulmeting geeft: Identiteit 60 procent, AD 50, Clients 75, Servers 40, Proces 55. De scorecard laat zien dat servers de laagste score hebben; de eerste drie acties: Security-logboek vergroten en centraliseren, RDP beperken tot het beheernetwerk, Print Spooler op DC's uitzetten. Na drie maanden volgt een nieuwe meting.

## Veelvoorkomende fouten

- **Te veel meetpunten.** Houd het kort; 20 is meer dan genoeg.
- **Zelf scores verhogen zonder bron.** Voeg per punt de bron of het bewijs toe.
- **Alleen het cijfer rapporteren.** Een score zonder actielijst verandert niets.
- **Meetpunten wijzigen per kwartaal.** Dan is de trend niet vergelijkbaar; wijzig alleen bewust en leg dat vast.

## Controle achteraf

1. Elk meetpunt heeft een eigenaar, bron en datum van meting.
2. De zwakste drie punten staan als actie met einddatum in de planning.
3. De vorige scorecard is bewaard voor de trend.

> [!INFO] Dit sjabloon is een praktijkvoorbeeld en geen norm. Pas de meetpunten aan op risico, omvang en eventuele eisen uit een kader als BIO of ISO 27001.

## Waarschuwingen

> [!LET OP] Een scorecard met gevoelige details (zoals namen van beheerders of ontbrekende beveiliging) is zelf een aantrekkelijk document. Deel hem alleen met wie hem nodig heeft.

---
id: entra-aanmeldlogs-onderzoeken-graph
title: Entra-aanmeldlogs onderzoeken - mislukte en verdachte aanmeldingen vinden
category: security
subcategory: Windows, AD en identiteit
description: Aanmeldingen in Microsoft Entra ID bekijken in het beheercentrum en met Microsoft Graph PowerShell, de belangrijkste velden lezen en patronen herkennen zoals herhaalde fouten en onverwachte locaties.
kind: troubleshooting
platform: Microsoft Entra ID, Microsoft Graph PowerShell
version: Bewaartermijn en beschikbare velden hangen af van licentie; controleer in jouw tenant
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Graph PowerShell, Conditional Access]
tags: [entra aanmeldlogs, sign-in logs, aanmeldingen, get-mgauditlogsignin, foutcode, error code, conditional access resultaat, ip-adres, locatie, clientapp, legacy authentication, interactieve aanmelding, niet-interactief, 50126, 53003, 50053, mislukte aanmelding, onderzoek, audit logs]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W1]
related: [entra-conditional-access-concept, inlogaanvallen-brute-force-spraying-herkennen, gecompromitteerd-account-afhandelen, mfa-authenticatie, entra-security-defaults-versus-conditional-access, entra-id-gebruikers-groepen-graph]
rights: Lezen vraagt een rol als Reports Reader, Security Reader of Global Reader; Graph-scope AuditLog.Read.All
status: official
errorcodes: [50126, 53003, 50053]
source: Microsoft Learn - Sign-in logs in Microsoft Entra ID (niet live gecontroleerd) | https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-sign-ins | official | 2026-12-02
source: Microsoft Learn - Get-MgAuditLogSignIn (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/microsoft.graph.reports/get-mgauditlogsignin | official | 2026-12-02
---
## Doel

De **aanmeldlogs** van Microsoft Entra ID tonen wie wanneer vanaf waar met welke app en welk resultaat is aangemeld, en welke Conditional Access-beleidsregels zijn toegepast. Ze zijn de eerste plek om te kijken bij een melding van een verdachte aanmelding of een gebruiker die niet kan inloggen.

## Wanneer gebruik je dit?

- Een gebruiker meldt dat inloggen mislukt en je wilt weten waarom.
- Je vermoedt password spraying of een gestolen account.
- Je controleert of een nieuw Conditional Access-beleid (in report-only) iemand zou buitensluiten.

## Wat je in een regel leest

| Veld | Betekenis |
| --- | --- |
| Datum en tijd | Moment van de poging (UTC in de ruwe gegevens) |
| Gebruiker | UserPrincipalName |
| Toepassing | Welke app of dienst de aanmelding vroeg |
| Status en foutcode | Gelukt, mislukt, onderbroken, met een code |
| IP-adres en locatie | Bron van de poging |
| Clientapp | Browser, mobiele app of een oud protocol |
| Conditional Access | Welke beleidsregels zijn toegepast en met welk resultaat |
| Interactief of niet-interactief | Persoon aan het toetsenbord of een token dat wordt vernieuwd |

## Veelgezien foutcodes

| Code | Betekenis (volgens de Microsoft-documentatie) |
| --- | --- |
| 50126 | Ongeldige gebruikersnaam of wachtwoord |
| 53003 | Geblokkeerd door Conditional Access |
| 50053 | Account vergrendeld (te veel pogingen) of geblokkeerd door Smart Lockout |

> [!VERIFIEER] Foutcodes en hun omschrijving wijzigen met updates. Zoek de code altijd op in de actuele Microsoft-lijst met aanmeldfouten.

## Commando's

Mislukte aanmeldingen van de laatste dag voor één gebruiker:

```powershell safe
Connect-MgGraph -Scopes 'AuditLog.Read.All'
$vanaf = (Get-Date).AddDays(-1).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
Get-MgAuditLogSignIn -Filter "userPrincipalName eq 'jdevries@contoso.com' and createdDateTime ge $vanaf" -All |
    Select-Object CreatedDateTime, AppDisplayName, IPAddress, ClientAppUsed,
        @{n='Fout';e={ $_.Status.ErrorCode }}, @{n='Reden';e={ $_.Status.FailureReason }} |
    Sort-Object CreatedDateTime
```

Welke IP-adressen veroorzaken de meeste mislukte aanmeldingen (let op: dit kan veel data zijn):

```powershell safe
Get-MgAuditLogSignIn -Filter "createdDateTime ge $vanaf" -Top 1000 |
    Where-Object { $_.Status.ErrorCode -ne 0 } |
    Group-Object IPAddress | Sort-Object Count -Descending | Select-Object -First 10 Count, Name
```

## Onderzoeksstappen

1. Zoek eerst de **laatste geslaagde** aanmelding en vergelijk de locatie en het apparaat met normaal gedrag.
2. Kijk bij mislukte aanmeldingen naar de **foutcode**: veel 50126 vanaf één IP past bij raden, veel verschillende accounts vanaf één IP bij spraying.
3. Controleer of **Conditional Access** het resultaat veroorzaakte (53003) en welk beleid.
4. Vind **legacy-clients** (bijvoorbeeld IMAP of oude mailclients) die tegen een nieuw beleid botsen.
5. Bij een bevestigd misbruik: sessies intrekken en wachtwoord resetten volgens `gecompromitteerd-account-afhandelen`.

## Voorbeeld

Een gebruiker meldt dat ze 's ochtends niet kan inloggen. Het log toont 12 pogingen met foutcode 50126 vanaf haar eigen IP, daarna 53003 zodra ze het goede wachtwoord invult vanaf haar telefoon op een mobiel netwerk buiten Nederland. Conclusie: ze typte eerst een verkeerd wachtwoord en het beleid dat toegang buiten het land blokkeert, heeft de tweede poging geblokkeerd. Het advies is geen uitzondering maar een tijdelijke uitzondering via de aangewezen procedure.

## Veelvoorkomende fouten

- **Tijdzone vergeten.** De logs staan in UTC; reken om naar lokale tijd.
- **Niet-interactieve aanmeldingen overslaan.** Tokenverversingen staan in een apart tabblad of een aparte query.
- **Alleen op IP-locatie vertrouwen.** VPN's en mobiele providers geven afwijkende locaties.
- **Te kort bewaren.** Bewaartermijn van de logs is beperkt; exporteer naar een logplatform als je langer terug wilt.

## Controle achteraf

1. De oorzaak van de mislukte aanmelding is vastgesteld en gedocumenteerd.
2. Bij misbruik zijn de vervolgstappen uitgevoerd en is de tijdlijn vastgelegd.
3. Een melding in het monitorsysteem bestaat voor veelvoorkomende patronen (pieken van 50126).

## Waarschuwingen

> [!LET OP] Aanmeldlogs bevatten persoonsgegevens (IP-adressen, locaties). Gebruik ze alleen voor het doel waarvoor ze zijn verzameld en beperk de toegang tot beheerders met een reden.

---
id: wachtwoordloos-vergelijking-hello-passkeys-authenticator
title: Wachtwoordloze aanmelding vergeleken - Windows Hello for Business, passkeys, FIDO2-sleutels en Authenticator
category: security
subcategory: Windows, AD en identiteit
description: Vergelijking van de wachtwoordloze opties in een Windows- en Entra-omgeving, met per methode het type apparaat, het gebruiksgemak, de phishingweerstand en de herstelroute.
kind: reference
platform: Windows 10/11, Microsoft Entra ID, iOS en Android
version: Beschikbaarheid en naamgeving veranderen snel; controleer de actuele documentatie
difficulty: gemiddeld
tech: [Windows Hello for Business, FIDO2, Microsoft Authenticator, Microsoft Entra ID]
tags: [wachtwoordloos, passwordless, windows hello for business, whfb, passkey, fido2, beveiligingssleutel, security key, authenticator, phishing-resistent, biometrie, pin, tpm, herstel, verlies, smartcard, mfa, vergelijking]
wp: [B1-K1-W2, B1-K2-W1]
related: [mfa-authenticatie, windows-hello-pin-herstel, windows-hello-face-setup, mfa-authenticator-herstel-identiteitscontrole, entra-conditional-access-concept, sspr-self-service-wachtwoordherstel-concept]
rights: Concept; instellen vraagt een beheerdersrol in Entra en eventueel Intune of groepsbeleid
status: general
errorcodes: []
source: Microsoft Learn - Passwordless authentication options for Microsoft Entra ID (niet live gecontroleerd) | https://learn.microsoft.com/en-us/entra/identity/authentication/concept-authentication-passwordless | official | 2026-12-02
source: Microsoft Learn - Windows Hello for Business overview (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/identity-protection/hello-for-business/ | official | 2026-12-02
---
## Doel

Wachtwoorden worden gephisht, hergebruikt en geraden. Wachtwoordloze methoden vervangen het wachtwoord door iets wat aan een apparaat of een fysieke sleutel is gebonden. Dit artikel vergelijkt de opties die in een Windows- en Entra-omgeving bestaan, zodat je een keuze per doelgroep kunt maken.

## Wanneer gebruik je dit?

- Je plant een uitrol van sterkere aanmelding en moet kiezen tussen methoden.
- Je krijgt de vraag "wat is het verschil tussen een passkey en Windows Hello?".
- Je ontwerpt het herstelproces voor verloren apparaten.

## Vergelijking

| Methode | Hoe het werkt | Past bij | Phishing-resistent | Herstel bij verlies |
| --- | --- | --- | --- | --- |
| Windows Hello for Business | Sleutelpaar op de pc (vaak in de TPM), ontgrendeld met pincode of biometrie | Vaste Windows-werkplek, werkaccount | Ja, gebonden aan het apparaat | Opnieuw registreren op een nieuw apparaat na identiteitscontrole |
| Passkey in de Authenticator-app | Sleutel op de telefoon, ontgrendeld met biometrie of pincode | Mobiele gebruikers, tweede apparaat | Ja, volgens de documentatie voor passkeys | Opnieuw registreren op een nieuwe telefoon |
| FIDO2-beveiligingssleutel | Fysieke USB- of NFC-sleutel met pincode | Beheerders, gedeelde werkplekken | Ja | Een tweede sleutel registreren als reserve |
| Microsoft Authenticator (melding met nummerkeuze) | Telefoon vraagt een nummer te kiezen na aanmelding | Algemene MFA | Beter dan SMS, maar niet volledig phishing-resistent | Telefoon vervangen en opnieuw registreren |
| SMS of telefoongesprek | Code via de telefoonlijn | Noodoplossing | Nee | Nummer wijzigen |
| Smartcard of certificaat | Certificaat op een kaart | Hoge beveiliging, bestaande PKI | Ja | Nieuwe kaart uitgeven |

> [!INFO] Een Windows Hello-pincode is niet hetzelfde als een wachtwoord: hij werkt alleen op dat ene apparaat en wordt niet over het netwerk verstuurd.

## Keuzehulp

1. **Beheerders**: FIDO2-sleutels (twee per persoon) of Windows Hello for Business op een PAW.
2. **Kantoorwerkers met een vaste pc**: Windows Hello for Business.
3. **Mobiele werkers en gedeelde pc's**: passkey in Authenticator of een FIDO2-sleutel.
4. **Noodgevallen**: een gecontroleerd herstelproces, geen blijvend zwakke methode.

## Controle van de huidige staat

Welke aanmeldmethoden heeft een gebruiker geregistreerd (leesactie met Microsoft Graph PowerShell):

```powershell safe
Connect-MgGraph -Scopes 'UserAuthenticationMethod.Read.All'
Get-MgUserAuthenticationMethod -UserId 'jdevries@contoso.com' | ForEach-Object { $_.AdditionalProperties['@odata.type'] }
```

Windows Hello-status op de pc: gebruik in een opdrachtprompt van de gebruiker:

```cmd safe
dsregcmd /status
```

In de sectie met gebruikersstatus staat onder meer of het apparaat aan Entra is gekoppeld en of er een Windows Hello-sleutel is ingericht.

## Voorbeeld

Een organisatie met 250 medewerkers kiest: Windows Hello for Business op alle beheerde pc's, een passkey in de Authenticator-app als tweede methode en voor de vier beheerders twee FIDO2-sleutels per persoon. SMS wordt uitgeschakeld in het authenticatiemethodebeleid. Het herstel loopt via een live-identiteitscontrole door de servicedesk volgens `mfa-authenticator-herstel-identiteitscontrole`.

## Veelvoorkomende fouten

- **Eén methode registreren.** Bij verlies is dan toegang kwijt; registreer altijd een tweede.
- **Zwakke terugvalmethode laten staan.** SMS en vragen verlagen de totale sterkte.
- **Windows Hello zonder TPM.** Het werkt, maar de sleutel zit dan minder goed beschermd.
- **Herstel zonder identiteitscontrole.** De helpdesk wordt het zwakke punt.

## Controle achteraf

1. Gebruikers kunnen zonder wachtwoord inloggen op hun primaire apparaat.
2. Elke gebruiker heeft minstens twee methoden.
3. Het herstelproces is getest met een echte, afgesproken situatie.

## Waarschuwingen

> [!LET OP] Zet het wachtwoord pas uit voor aanmelding wanneer herstel en noodtoegang werken. Anders sluit je gebruikers of jezelf buiten.

---
id: hybride-authenticatie-phs-pta-federatie-vergelijking
title: Hybride authenticatie vergeleken - Password Hash Sync, pass-through en federatie
category: security
subcategory: Windows, AD en identiteit
description: De drie manieren waarop een on-premises AD aan Microsoft Entra ID is gekoppeld voor aanmelding vergeleken op beschikbaarheid, risico, kosten en gedrag bij een storing, met een beslisregel.
kind: reference
platform: Active Directory, Microsoft Entra Connect, Microsoft Entra ID
version: Productnamen en functies wijzigen; controleer de actuele documentatie van Microsoft Entra Connect
difficulty: gevorderd
tech: [Microsoft Entra Connect, Active Directory, Microsoft Entra ID, AD FS]
tags: [hybride identiteit, password hash synchronization, phs, pass-through authentication, pta, federatie, ad fs, entra connect, single sign-on, seamless sso, aanmelden, on-premises, cloud, beschikbaarheid, storing, authenticatiemethode, leaked credentials]
wp: [B1-K1-W2, B1-K2-W1]
related: [entra-connect-hybrid-identity-concept, sspr-self-service-wachtwoordherstel-concept, entra-conditional-access-concept, ad-tiering-model-admin-hardening, mfa-authenticatie, zero-trust-netwerksegmentatie-microsegmentatie]
rights: Concept; wijzigen van de methode vraagt Global Administrator en toegang tot de Entra Connect-server
status: general
errorcodes: []
source: Microsoft Learn - Choose the right authentication method for your Microsoft Entra hybrid identity solution (niet live gecontroleerd) | https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/choose-ad-authn | official | 2026-12-02
---
## Doel

In een hybride omgeving bepaalt een keuze **waar het wachtwoord van een gebruiker wordt gecontroleerd** wanneer hij zich bij Microsoft 365 aanmeldt: in de cloud, via een agent on-premises, of via een eigen federatieserver. Dit artikel zet de drie hoofdopties naast elkaar zodat je bewust kiest en weet wat er gebeurt bij een storing of aanval.

## Wanneer gebruik je dit?

- Je beheert een hybride omgeving en vraagt je af of de bestaande federatie nog nodig is.
- Je plant een migratie naar de cloud en wilt het risico van de aanmeldroute kennen.
- Een auditor vraagt waarom de gekozen methode past bij de eisen.

## Vergelijking

| Eigenschap | Password Hash Sync (PHS) | Pass-through Authentication (PTA) | Federatie (bijvoorbeeld AD FS) |
| --- | --- | --- | --- |
| Waar wordt het wachtwoord gecontroleerd | In de cloud, met een gesynchroniseerde afgeleide hash | On-premises, via een agent | On-premises, via de federatieserver |
| Moet on-premises beschikbaar zijn voor aanmelden | Nee | Ja | Ja |
| Extra servers | Alleen Entra Connect | Entra Connect plus agents | Federatieservers, proxy's, certificaten |
| Complexiteit en onderhoud | Laag | Middel | Hoog |
| Bescherming tegen gelekte referenties (detectie in de cloud) | Mogelijk | Beperkt | Beperkt |
| Gedrag bij een storing van de AD | Aanmelden in de cloud blijft werken | Aanmelden mislukt zonder agent | Aanmelden mislukt zonder federatieserver |
| Past bij | De meeste organisaties | Eisen dat wachtwoord niet in de cloud wordt gecontroleerd | Bijzondere eisen zoals smartcards of eigen claimregels |

> [!INFO] Welke gegevens PHS precies naar de cloud synchroniseert (een afgeleide van de hash, niet het wachtwoord zelf) staat in de Microsoft-documentatie. Lees die voor je een dossier voor de beveiligingsfunctionaris samenstelt.

## Beslisregel

1. Begin met **PHS** tenzij er een concrete reden is om het niet te doen. Het is het eenvoudigst en het minst afhankelijk van on-premises systemen.
2. Kies **PTA** als beleid of regelgeving vraagt dat het wachtwoord on-premises wordt gecontroleerd, en je geen federatie wilt.
3. Kies **federatie** alleen voor eisen die PHS en PTA niet dekken en als je de extra beheerlast aankunt.
4. Je kunt PHS als **reserve** laten meedraaien bij PTA of federatie, zodat aanmelden blijft werken bij een storing.

## Wat te controleren in de bestaande omgeving

De huidige methode staat in de Entra Connect-configuratie en in het beheercentrum onder Entra Connect. Op de Entra Connect-server kun je de status van de synchronisatie bekijken met de ADSync-module:

```powershell safe admin
Import-Module ADSync
Get-ADSyncScheduler | Select-Object SyncCycleEnabled, NextSyncCyclePolicyType, NextSyncCycleStartTimeInUTC
```

De uitkomst toont of de synchronisatiecyclus aan staat en wanneer de volgende start; het geeft niet de gekozen aanmeldmethode weer. Voor die methode gebruik je het Entra Connect-programma of het beheercentrum.

## Voorbeeld

Een bedrijf draait nog AD FS dat vier jaar oud is, met certificaten die jaarlijks verlengd worden. Aanmelden is meerdere keren uitgevallen door certificaatverloop. Besluit: PHS inschakelen als parallelle methode, testen met een pilotgroep, de federatie uitzetten voor het hoofddomein en later de servers uitfaseren. Een terugdraaiplan bestaat uit het weer inschakelen van federatie op het domein.

## Veelvoorkomende fouten

- **Federatie behouden uit gewoonte.** Extra servers vergroten het aanvalsoppervlak en de uitvalkans.
- **PTA zonder redundantie.** Eén agent is een single point of failure; installeer er meerdere.
- **Geen reserve.** Zonder PHS-reserve stopt de cloudaanmelding bij uitval van de on-premises route.
- **De Entra Connect-server als gewone server behandelen.** Het is een Tier 0-systeem; zie `ad-tiering-model-admin-hardening`.

## Controle achteraf

1. Een testgebruiker kan zich aanmelden via de gekozen methode.
2. Een gesimuleerde storing (agent of server uit) laat het verwachte gedrag zien.
3. De Entra Connect-server staat in het Tier 0-beleid en is beperkt toegankelijk.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig de aanmeldmethode van een domein niet zonder testplan, terugdraaiplan en een tweede beheerder. Fouten kunnen alle gebruikers buitensluiten.

---
id: lokale-standaardaccounts-windows-beoordelen
title: Standaard lokale accounts in Windows beoordelen - Administrator, Guest, DefaultAccount
category: security
subcategory: Windows, AD en identiteit
description: Welke ingebouwde lokale accounts Windows kent, wat hun status hoort te zijn en hoe je ze op een client of server controleert en veilig beheert.
kind: reference
platform: Windows 10/11, Windows Server 2016+
version: Accountnamen kunnen in andere taalversies anders heten; controleer via de SID
difficulty: beginner
tech: [PowerShell, Windows, Lokale gebruikers]
tags: [administrator, guest, gast, defaultaccount, wdagutilityaccount, ingebouwde accounts, lokale gebruikers, get-localuser, disable-localuser, rename-localuser, sid 500, laps, lokale beheerder, hernoemen, uitschakelen, baseline]
wp: [B1-K1-W1, B1-K1-W2]
related: [lokale-gebruikers-groepen, wachtwoordbeleid-laps, windows-laps-cmdlets-beheer, pass-the-hash-concept-mitigaties, windows-gpo-security-baseline-hardening, cis-benchmarks-security-baselines]
rights: Lezen kan als gewone gebruiker; wijzigen vraagt lokale beheerder
status: official
errorcodes: []
source: Microsoft Learn - Local Accounts (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/identity-protection/access-control/local-accounts | official | 2026-12-02
source: Microsoft Learn - Get-LocalUser (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.localaccounts/get-localuser | official | 2026-12-02
---
## Doel

Elke Windows-installatie heeft ingebouwde lokale accounts. Een deel is uitgeschakeld, een deel is bedoeld voor het systeem zelf. Een beheerder moet weten welk account wat doet en welke status normaal is, zodat een afwijking opvalt.

## Wanneer gebruik je dit?

- Bij het opstellen of controleren van een werkplek- of serverbaseline.
- Bij een audit die vraagt hoe lokale accounts zijn beheerd.
- Voordat je Windows LAPS invoert en moet kiezen welk lokaal account het wachtwoord krijgt.

## De accounts

| Account | Doel | Verwachte status |
| --- | --- | --- |
| Administrator (SID eindigt op -500) | Eerste lokale beheerder, bij installatie aangemaakt | Op werkstations meestal uitgeschakeld; als het gebruikt wordt, laat LAPS het wachtwoord beheren |
| Guest (SID -501) | Anoniem gastaccount | Uitgeschakeld |
| DefaultAccount (SID -503) | Systeemaccount voor gebruikerloze scenario's | Uitgeschakeld, niet verwijderen |
| WDAGUtilityAccount | Gebruikt door Microsoft Defender Application Guard | Uitgeschakeld of door het systeem beheerd; niet verwijderen |
| Eigen lokale beheeraccount | Aangemaakt door IT voor beheer of noodtoegang | Beheerd met LAPS, uniek per machine |

> [!INFO] Een domeinaccount met de RID 500 (het ingebouwde domeinadministrator) is een ander account. Voor dat account geldt: sterk wachtwoord, niet voor dagelijks gebruik en liefst alleen als noodaccount.

## Commando's

Alle lokale accounts met status en laatste wachtwoordwijziging:

```powershell safe
Get-LocalUser | Select-Object Name, Enabled, PasswordLastSet, LastLogon, SID | Sort-Object Name
```

Alleen het ingebouwde beheeraccount aan de hand van de SID (onafhankelijk van de taal):

```powershell safe
Get-LocalUser | Where-Object { $_.SID.Value -like '*-500' } | Select-Object Name, Enabled, PasswordLastSet
```

Een account uitschakelen:

```powershell change admin
Disable-LocalUser -Name 'Guest'
```

Een account hernoemen (verbergt het niet echt, maar vermindert alleen ruis van naïeve pogingen):

```powershell change admin
Rename-LocalUser -Name 'Administrator' -NewName 'LokaalBeheer'
```

## Beleid of per machine

Via groepsbeleid kun je onder Computer Configuration > Windows Settings > Security Settings > Local Policies > Security Options de instellingen **Accounts: Guest account status** en **Accounts: Rename administrator account** beheren. Gebruik dat voor een vloot, niet handmatige commando's.

## Voorbeeld

Een audit op 30 werkstations toont dat op twee machines het account `Guest` is ingeschakeld (een oud image) en op vier het ingebouwde Administrator-account met een wachtwoord dat al drie jaar oud is. Aanpak: GPO die Guest uitschakelt, LAPS voor het beheeraccount en een opruiming van de afwijkende machines.

## Veelvoorkomende fouten

- **DefaultAccount of WDAGUtilityAccount verwijderen.** Ze horen bij Windows; schakel ze uit, verwijder ze niet.
- **Op de naam vertrouwen.** In een andere taalversie heten accounts anders; zoek via de SID.
- **Alleen hernoemen en daarmee klaar zijn.** De SID blijft bekend; het echte werk is een uniek en beheerd wachtwoord.
- **Lokale beheeraccounts met dezelfde wachtwoorden.** Dat is precies het risico dat LAPS verhelpt.

## Controle achteraf

1. Het rapport toont Guest en DefaultAccount als uitgeschakeld.
2. Elk gebruikt lokaal beheeraccount heeft een recente `PasswordLastSet` en een uniek wachtwoord.
3. Een nieuwe machine uit het standaard-image voldoet aan hetzelfde beeld.

## Waarschuwingen

> [!LET OP] Schakel het enige lokale beheeraccount niet uit voordat je zeker weet dat er een andere bruikbare beheerder bestaat, anders kun je de machine alleen nog herstellen met extra moeite.

---
id: dmarc-rapporten-lezen-beleid-opschalen
title: DMARC-rapporten lezen en het beleid veilig opschalen van none naar reject
category: security
subcategory: Windows, AD en identiteit
description: Een vaste aanpak om met DMARC-aggregaatrapporten alle legitieme afzenders van een domein te vinden en het DMARC-beleid gefaseerd te verhogen van p=none naar quarantine en reject.
kind: procedure
platform: DNS, Microsoft 365, Exchange Online
version: Algemene mailstandaarden; ontvangers verwerken DMARC verschillend
difficulty: gemiddeld
tech: [DNS, DMARC, SPF, DKIM, PowerShell]
tags: [dmarc, aggregaatrapport, rua, ruf, p=none, quarantine, reject, pct, alignment, spf, dkim, afzenders, spoofing, mailauthenticatie, resolve-dnsname, _dmarc, domein, maildomein, rapporten, opschalen]
wp: [B1-K1-W2, B1-K2-W1]
related: [emailbeveiliging-spf-dkim-dmarc, phishing-mailheaders-analyseren, exo-message-trace-mailflow, m365-email-quarantaine-diagnose, exchange-mailbox-forwarding-rule-audit]
rights: DNS-wijzigingen vragen beheer van de domeinzone; rapporten lezen vraagt een ontvangstadres of een rapportagedienst
status: official
errorcodes: []
source: Microsoft Learn - Use DMARC to validate email (niet live gecontroleerd) | https://learn.microsoft.com/en-us/defender-office-365/email-authentication-dmarc-configure | official | 2026-12-02
source: RFC 7489 DMARC (niet live gecontroleerd) | https://www.rfc-editor.org/rfc/rfc7489 | official | 2026-12-02
---
## Doel

Het artikel `emailbeveiliging-spf-dkim-dmarc` legt SPF, DKIM en DMARC uit en laat de records zien. Dit artikel gaat over de stap daarna: met de rapporten die ontvangers terugsturen alle legitieme afzenders vinden en het DMARC-beleid verhogen zonder dat echte mail verloren gaat.

## Wanneer gebruik je dit?

- Je domein heeft een DMARC-record met `p=none` en wilt naar `reject`.
- Een leverancier verstuurt mail namens je domein en je weet niet of die goed is ingesteld.
- Je ziet spoofing van je domein en wilt die tegenhouden.

## Wat een aggregaatrapport bevat

Ontvangers sturen (meestal dagelijks) een XML-rapport naar het adres in `rua=`. Per afzend-IP staat er het aantal berichten, of SPF en DKIM geslaagd zijn, of ze op je domein uitgelijnd waren (alignment) en wat de ontvanger met het bericht deed. Zelf lezen is mogelijk, maar bij meer dan enkele rapporten per dag gebruik je een rapportagedienst die XML naar een overzicht omzet.

## Commando's

Het huidige DMARC-record bekijken:

```powershell safe
Resolve-DnsName -Name _dmarc.contoso.com -Type TXT | Select-Object -ExpandProperty Strings
```

SPF-record controleren:

```powershell safe
Resolve-DnsName -Name contoso.com -Type TXT | Where-Object { $_.Strings -match '^v=spf1' } | Select-Object -ExpandProperty Strings
```

Een voorbeeldrecord om met rapportage te beginnen (invoeren in de DNS-zone als TXT op `_dmarc`):

```text
v=DMARC1; p=none; rua=mailto:dmarc-rapporten@contoso.com; fo=1
```

## Opschalen in fasen

| Fase | Beleid | Wat je doet | Duur |
| --- | --- | --- | --- |
| 1 | `p=none` met `rua` | Alleen rapporten verzamelen | 4 tot 8 weken |
| 2 | Alle legitieme afzenders vinden | Per afzend-IP: eigen systeem, leverancier of onbekend; SPF en DKIM instellen voor leveranciers | Doorlopend |
| 3 | `p=quarantine; pct=10` | Een deel van de mislukte mail naar spam | 2 tot 4 weken |
| 4 | `pct` omhoog naar 100 | Meer mail wordt getroffen; meet klachten | 2 tot 4 weken |
| 5 | `p=reject` | Niet-uitgelijnde mail wordt geweigerd | Blijvend |

## Beoordelingsvraag per afzender in het rapport

1. **Wie is het?** Het eigen mailplatform, een nieuwsbrieftool, een CRM, een printer, een onbekende?
2. **Slaagt SPF of DKIM met alignment?** Dat is wat DMARC vraagt: minstens één van beide moet slagen op het domein dat in de afzenderregel staat.
3. **Wat moet er gebeuren?** Leverancier laten instellen met een DKIM-sleutel van je domein, of niet langer toelaten.

## Voorbeeld

Het rapport toont 4.200 berichten per week vanaf een IP-adres van een nieuwsbrieftool met SPF geslaagd maar niet uitgelijnd en DKIM niet aanwezig. De tool verstuurt in naam van `nieuws@contoso.com`. Plan: de tool laten instellen voor DKIM-ondertekening met het domein `contoso.com` (CNAME-records zoals de leverancier die voorschrijft), na twee weken opnieuw meten en pas daarna naar `quarantine`.

## Veelvoorkomende fouten

- **Direct `p=reject` zetten.** Legitieme mail van leveranciers kan worden geweigerd.
- **Te veel SPF-opzoekingen.** SPF mag maximaal 10 DNS-opzoekingen veroorzaken; bij overschrijding faalt het.
- **Subdomeinen vergeten.** Subdomeinen erven het beleid via `sp=`; stel dat bewust in.
- **Rapportageadres zonder bewaking.** Rapporten stromen binnen en niemand leest ze.

## Controle achteraf

1. Het DMARC-record met het nieuwe beleid is zichtbaar via `Resolve-DnsName` en het aantal mislukte legitieme berichten is nul of verklaard.
2. Alle leveranciers die namens het domein versturen zijn gedocumenteerd.
3. Er is een vaste maandelijkse controle van de rapporten.

> [!INFO] DMARC-handhaving is afhankelijk van de ontvanger. Een groot deel doet er rekening mee, maar het is geen garantie dat spoofing helemaal stopt.

## Waarschuwingen

> [!LET OP] Verhoog het beleid niet vlak vóór een mailing, migratie of leverancierswissel. Wacht tot de situatie stabiel is, zodat je een afwijking kunt herkennen.

---
id: windows-interactive-logon-beleid-slotscherm-time-out
title: Interactieve aanmelding beveiligen - slotscherm, laatste gebruiker en wachtwoordcache
category: security
subcategory: Windows, AD en identiteit
description: De groepsbeleidsinstellingen onder Interactive logon die schermtime-out, tonen van de laatste gebruiker, waarschuwingsbericht en gecachte aanmeldingen bepalen, met verwachte effecten per type apparaat.
kind: reference
platform: Windows 10/11, Windows Server 2016+
version: Beleidsnamen komen uit Security Options; standaardwaarden kunnen per versie verschillen
difficulty: gemiddeld
tech: [Groepsbeleid, Windows, Register]
tags: [interactive logon, slotscherm, machine inactivity limit, inactivitytimeoutsecs, do not display last user name, dontdisplaylastusername, legal notice, bericht bij aanmelden, cached logons, cachedlogonscount, ctrl+alt+del, security options, groepsbeleid, sessie vergrendelen, kiosk, werkplek]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-gpo-security-baseline-hardening, windows-dynamic-lock-configureren, cis-benchmarks-security-baselines, windows-4624-logon-types-lezen-tabel, windows-tijdelijk-profiel-signin]
rights: Instellen vraagt rechten op de GPO; lezen van het register kan als gewone gebruiker
status: official
errorcodes: []
source: Microsoft Learn - Interactive logon security policy settings (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/threat-protection/security-policy-settings/security-policy-settings | official | 2026-12-02
---
## Doel

Onder **Security Options** in het lokale en groepsbeleid staan instellingen die bepalen hoe de aanmeldscherm zich gedraagt: hoe snel een scherm vergrendelt, of de laatste gebruikersnaam zichtbaar blijft, of er een waarschuwingsbericht komt en hoe vaak domeinreferenties lokaal worden bewaard. Ze zijn klein, maar ze komen steeds terug in baselines en audits.

## Wanneer gebruik je dit?

- Bij het opstellen van een werkplekbaseline.
- Een auditor vraagt om automatische vergrendeling na inactiviteit.
- Je beheert gedeelde of publiek toegankelijke pc's en wilt dat de vorige gebruiker niet zichtbaar blijft.

## Instellingen

| Beleid (Security Options) | Registerwaarde | Effect |
| --- | --- | --- |
| Interactive logon: Machine inactivity limit | `InactivityTimeoutSecs` | Vergrendelt na het opgegeven aantal seconden zonder invoer |
| Interactive logon: Do not display last user name | `DontDisplayLastUserName` | Verbergt de laatst aangemelde gebruiker |
| Interactive logon: Message title and text for users attempting to log on | `LegalNoticeCaption`, `LegalNoticeText` | Toont een bericht vóór aanmelden |
| Interactive logon: Number of previous logons to cache | `CachedLogonsCount` | Aantal domeinaanmeldingen dat lokaal wordt bewaard voor offline gebruik |
| Interactive logon: Do not require CTRL+ALT+DEL | `DisableCAD` | Hoort uitgeschakeld (dus Ctrl+Alt+Del wel vereist) in strenge omgevingen |

De waarden staan onder `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System`, behalve `CachedLogonsCount` dat onder `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon` staat.

## Commando's

Huidige waarden op een client lezen:

```powershell safe
$sys = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -ErrorAction SilentlyContinue
$sys | Select-Object InactivityTimeoutSecs, DontDisplayLastUserName, DisableCAD, LegalNoticeCaption
(Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon').CachedLogonsCount
```

Toon welke GPO's de instelling beheren:

```cmd safe
gpresult /h C:\Temp\gpresult.html /f
```

Open het HTML-bestand en zoek op "Interactive logon".

## Afwegingen

- **Inactiviteitslimiet**: een korte limiet (bijvoorbeeld 600 tot 900 seconden) beperkt het risico van een onbeheerd scherm; wees terughoudend bij kiosken of presentaties.
- **Laatste gebruiker verbergen**: voorkomt het uitlekken van gebruikersnamen op gedeelde pc's; gebruikers moeten hun naam dan zelf intypen.
- **Aanmeldbericht**: zinnig voor juridische waarschuwing; houd de tekst kort. Sommige oudere toepassingen kunnen er last van hebben.
- **Gecachte aanmeldingen**: bij 0 kunnen laptops niet offline inloggen; bij een hoog getal blijven oude referenties langer lokaal. Veel organisaties kiezen een klein getal voor laptops en 0 voor servers; dat is een eigen afweging.

## Voorbeeld

Een baseline schrijft voor: inactiviteitslimiet 900 seconden, laatste gebruiker verborgen op gedeelde pc's in de balie, Ctrl+Alt+Del vereist, en gecachte aanmeldingen op 2 voor laptops. De GPO wordt eerst op de IT-afdeling getest; daarna volgt een uitrol per OU. Na de eerste week meldt de receptie dat de agenda op het scherm vergrendelt tijdens vergaderingen; voor die pc's volgt een uitzonderings-GPO met een hogere limiet.

## Veelvoorkomende fouten

- **Een limiet zonder overleg.** Presentatie- en vergaderpc's vergrendelen dan op het verkeerde moment.
- **Cache op 0 bij laptops.** Gebruikers die buiten het kantoor werken, kunnen niet meer inloggen.
- **Instelling in de verkeerde sectie.** Computerbeleid werkt alleen op machines, niet op gebruikers-OU's.
- **Geen controle na invoering.** Controleer met `gpresult` of de instelling echt toegepast is.

## Controle achteraf

1. De registerwaarden tonen de bedoelde waarden op een testmachine.
2. Een testgebruiker ervaart het verwachte gedrag (vergrendeling, geen laatste gebruikersnaam).
3. De helpdesk heeft een korte instructie voor veelgestelde vragen.

## Waarschuwingen

> [!LET OP] Pas deze instellingen niet aan op servers of domeincontrollers zonder test. Inactiviteitsvergrendeling op een serverconsole kan beheerprocedures verstoren.

---
id: wachtwoordrichtlijnen-nist-nl-ad-beleid-vertalen
title: Moderne wachtwoordrichtlijnen vertaald naar een AD-wachtwoordbeleid
category: security
subcategory: Windows, AD en identiteit
description: Hoe de aanbevelingen uit NIST SP 800-63B (lengte boven complexiteit, geen verplichte periodieke wijziging, blokkadelijsten) zich laten vertalen naar de instellingen in Active Directory en Entra ID.
kind: concept
platform: Active Directory, Microsoft Entra ID
version: Richtlijnen veranderen; controleer de actuele versie van NIST SP 800-63B en nationale adviezen
difficulty: gemiddeld
tech: [Active Directory, PowerShell, Microsoft Entra ID]
tags: [wachtwoordbeleid, nist 800-63b, wachtwoordlengte, complexiteit, wachtwoord verlopen, periodieke wijziging, blokkadelijst, banned passwords, password protection, fine-grained password policy, passphrase, ncsc, set-addefaultdomainpasswordpolicy, mfa, lockout]
wp: [B1-K1-W2, B1-K2-W1]
related: [wachtwoordbeleid-laps, windows-lokaal-wachtwoordbeleid-net-accounts, ad-account-lockout-diagnose, mfa-authenticatie, password-hashing-encryptie-symmetrisch-asymmetrisch, sspr-self-service-wachtwoordherstel-concept]
rights: Lezen kan als domeingebruiker; wijzigen van het domeinbeleid vraagt Domain Admin
status: general
errorcodes: []
source: NIST SP 800-63B Digital Identity Guidelines (niet live gecontroleerd) | https://pages.nist.gov/800-63-3/sp800-63b.html | official | 2026-12-02
source: Microsoft Learn - Get-ADDefaultDomainPasswordPolicy (niet live gecontroleerd) | https://learn.microsoft.com/en-us/powershell/module/activedirectory/get-addefaultdomainpasswordpolicy | official | 2026-12-02
---
## Doel

Klassieke wachtwoordbeleid met verplichte symbolen en verplichte wijziging elke 90 dagen leidt vaak tot voorspelbare wachtwoorden zoals `Zomer2026!`. Moderne richtlijnen, waaronder NIST SP 800-63B, adviseren een andere aanpak. Dit artikel zet die adviezen om in instellingen die je in AD en Entra kunt kiezen.

## Wanneer gebruik je dit?

- Je herziet het wachtwoordbeleid en wilt het onderbouwen.
- Een klant of auditor vraagt waarom er geen periodieke wijziging meer is.
- Je plant de invoering van MFA en wilt tegelijk het beleid afstemmen.

## De kernpunten en wat ze betekenen

| Richtlijn (samengevat) | Vertaling naar de praktijk |
| --- | --- |
| Lengte is belangrijker dan complexiteitsregels | Kies een minimale lengte (veel organisaties kiezen 12 of meer); laat spaties en lange zinnen toe |
| Geen verplichte periodieke wijziging zonder aanleiding | Zet vervaldatum uit of op een lange termijn; wijzig wel bij vermoeden van misbruik |
| Controleer nieuwe wachtwoorden tegen lijsten met gelekte en veelgebruikte wachtwoorden | Entra Password Protection (verboden lijst) en eigen lijst met bedrijfsnamen |
| Laat plakken toe in het wachtwoordveld | Geen blokkade voor wachtwoordmanagers |
| Gebruik MFA | MFA verlaagt het risico van elk gestolen wachtwoord |
| Beperk pogingen | Lockoutbeleid met een drempel die spraying afremt maar geen denial-of-service veroorzaakt |

> [!VERIFIEER] De exacte minimale lengte en aanbevelingen staan in de actuele versie van NIST SP 800-63B en in lokale adviezen zoals die van het NCSC. Controleer ze voordat je een getal in een beleid zet.

## Commando's

Het huidige domeinwachtwoordbeleid bekijken:

```powershell safe
Import-Module ActiveDirectory
Get-ADDefaultDomainPasswordPolicy | Select-Object MinPasswordLength, ComplexityEnabled, MaxPasswordAge, MinPasswordAge, PasswordHistoryCount, LockoutThreshold, LockoutDuration, LockoutObservationWindow
```

Een eventueel fijnmazig beleid (voor beheerders) tonen:

```powershell safe
Get-ADFineGrainedPasswordPolicy -Filter * | Select-Object Name, Precedence, MinPasswordLength, ComplexityEnabled, MaxPasswordAge, AppliesTo
```

De minimale lengte van het domeinbeleid verhogen (wijzigt iets voor alle gebruikers):

```powershell change admin
Set-ADDefaultDomainPasswordPolicy -Identity contoso.local -MinPasswordLength 14
```

Een verhoogde lengte geldt alleen voor wachtwoorden die vanaf dat moment worden gewijzigd; bestaande wachtwoorden blijven geldig.

## Voorstel voor een beleid per groep

| Groep | Minimale lengte | Vervaldatum | MFA |
| --- | --- | --- | --- |
| Alle gebruikers | 12 | Geen verplichte wijziging, wel bij misbruik | Verplicht |
| Beheeraccounts | 16 of langer | Idem | Verplicht, bij voorkeur wachtwoordloos |
| Serviceaccounts | Gebruik gMSA of een lang willekeurig wachtwoord | Beheerd | Niet van toepassing |

## Voorbeeld

Een organisatie laat de vervaldatum van 90 dagen vallen, verhoogt de lengte van 8 naar 12, schakelt Entra Password Protection in met een eigen lijst (bedrijfsnaam, plaatsnamen, productnamen) en vraagt MFA voor iedereen. Na drie maanden is het aantal wachtwoordresets met 40 procent gedaald; het aantal pogingen met lijst-wachtwoorden in de aanmeldlogs is afgenomen.

## Veelvoorkomende fouten

- **Alleen de vervaldatum afschaffen.** Zonder lengte, blokkadelijsten en MFA is het beleid zwakker.
- **Veranderen zonder uitleg.** Gebruikers en auditors moeten het waarom weten.
- **Lengte zonder controle op gelekte wachtwoorden.** `Welkom12345` voldoet dan aan de lengte.
- **Serviceaccounts vergeten.** Die houden vaak een oud, vast wachtwoord.

## Controle achteraf

1. `Get-ADDefaultDomainPasswordPolicy` toont de bedoelde waarden.
2. De aanmeldlogs en lockoutmeldingen laten geen onverwachte stijging zien.
3. De beleidsmotivering is vastgelegd in het beveiligingsbeleid.

## Waarschuwingen

> [!LET OP] Wijzigingen in het domeinwachtwoordbeleid raken alle gebruikers en services. Test op een testdomein of fijnmazig beleid voor een pilotgroep voordat je het domeinbreed zet.

---
id: windows-services-accounts-onveilige-paden-inventariseren
title: Windows-services inventariseren - draaiend account, serviceaccounts en onveilige paden
category: security
subcategory: Windows, AD en identiteit
description: Een inventaris maken van services en hun uitvoerende account op een server, controleren op domeinaccounts met hoge rechten en op paden zonder aanhalingstekens die tot misbruik kunnen leiden.
kind: procedure
platform: Windows 10/11, Windows Server 2016+
version: CIM-klasse Win32_Service; beschikbaar in Windows PowerShell en PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, CIM, Windows]
tags: [services, windows services, startname, logon as, serviceaccount, localsystem, networkservice, win32_service, unquoted service path, pad zonder aanhalingstekens, privilege escalation, defensief, audit, inventaris, domeinaccount, gmsa, least privilege]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W1]
related: [serviceaccounts-eigenaarschap-levenscyclus, ad-gmsa-gebruik-beheren, windows-persistentie-controleren-taken-services-runkeys, windows-event-7045-4698-nieuwe-service-taak, privileged-groepen-audit-domain-admins-powershell, ad-kerberoasting-asrep-delegation-hardening]
rights: Lezen van services kan met een gewone gebruiker op de eigen machine; op afstand vraagt beheerrechten
status: official
errorcodes: []
source: Microsoft Learn - Win32_Service class (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/win32/cimwin32prov/win32-service | official | 2026-12-02
---
## Doel

Elke Windows-service draait onder een account: LocalSystem (zeer veel rechten), NetworkService, LocalService of een eigen account. Services onder domeinaccounts met hoge rechten zijn een groot risico omdat hun wachtwoord of ticket op een server staat. Een tweede risico is een servicepad met spaties zonder aanhalingstekens. Dit artikel is een inventaris en een beoordelingskader.

## Wanneer gebruik je dit?

- Bij een securityreview van een nieuwe of overgenomen server.
- Als voorbereiding op het omzetten van serviceaccounts naar gMSA.
- Na een pentestbevinding over servicepaden.

## Commando's

Alle services met het account waaronder ze draaien en hun pad:

```powershell safe
Get-CimInstance -ClassName Win32_Service |
    Select-Object Name, DisplayName, State, StartMode, StartName, PathName |
    Sort-Object StartName, Name | Format-Table -AutoSize -Wrap
```

Alleen services die onder een gewoon account draaien (dus niet onder een systeemaccount):

```powershell safe
Get-CimInstance -ClassName Win32_Service |
    Where-Object { $_.StartName -and $_.StartName -notmatch '^(LocalSystem|NT AUTHORITY\\|NT SERVICE\\)' } |
    Select-Object Name, StartName, State | Sort-Object StartName
```

Services met een pad dat spaties bevat, geen aanhalingstekens heeft en niet in de Windows-map staat:

```powershell safe
Get-CimInstance -ClassName Win32_Service |
    Where-Object { $_.PathName -and $_.PathName -notmatch '^"' -and $_.PathName -match '^[A-Za-z]:\\.* .*\.exe' -and $_.PathName -notmatch '^[A-Za-z]:\\Windows\\' } |
    Select-Object Name, PathName, StartName
```

Deze zoekopdracht is een eerste filter; een treffer vraagt handmatige beoordeling, want paden met argumenten kunnen valse treffers geven.

## Beoordeling per service

| Vraag | Vervolg |
| --- | --- |
| Draait de service onder een domeinaccount met beheerrechten? | Rechten verlagen of omzetten naar gMSA, zie `ad-gmsa-gebruik-beheren` |
| Is het account lid van Domain Admins? | Direct beoordelen; zie `privileged-groepen-audit-domain-admins-powershell` |
| Is er een eigenaar en documentatie? | Zo niet: eigenaar zoeken, zie `serviceaccounts-eigenaarschap-levenscyclus` |
| Zijn de rechten op de map met het programma beperkt? | Controleer of gewone gebruikers er niet kunnen schrijven |
| Heeft het pad spaties zonder aanhalingstekens? | Laat de leverancier of beheerder het pad aanpassen; wijzig niet zonder test |

## Een pad herstellen

Een pad corrigeer je in het register onder `HKLM\SYSTEM\CurrentControlSet\Services\<servicenaam>` in de waarde `ImagePath`. Maak eerst een back-up van de sleutel en doe het buiten productietijd:

```cmd change admin
reg export "HKLM\SYSTEM\CurrentControlSet\Services\VoorbeeldService" C:\Temp\VoorbeeldService.reg
```

Pas daarna `ImagePath` aan zodat het pad met spaties tussen aanhalingstekens staat, en start de service opnieuw.

## Voorbeeld

Op `APP01` draait `BackupAgent` onder `CONTOSO\svc-backup` en dat account blijkt lid van Domain Admins. Het pad is `C:\Program Files\Backup Agent\agent.exe` zonder aanhalingstekens. Acties: leveranciersdocumentatie voor de minimale rechten, het account uit Domain Admins halen, een gMSA gebruiken als de software dat ondersteunt, en het pad corrigeren in een onderhoudsvenster.

## Veelvoorkomende fouten

- **Alleen naar LocalSystem kijken.** Een domeinaccount met hoge rechten is vaak het grotere probleem.
- **Pad aanpassen zonder back-up.** Een tikfout stopt de service.
- **Alleen één server onderzoeken.** Gebruik dezelfde query op meerdere servers via PowerShell-remoting.
- **Rechten op de programmamap negeren.** Een veilig pad helpt niet als iedereen het bestand kan vervangen.

## Controle achteraf

1. Het rapport is bewaard en elke service heeft een eigenaar.
2. Services onder hoge domeinaccounts zijn omgezet of gerechtvaardigd.
3. De zoekopdracht voor paden zonder aanhalingstekens toont geen onverwachte treffers meer.

## Waarschuwingen

> [!LET OP] Wijzig het uitvoerende account van een productieservice niet zonder test en terugdraaiplan. Afhankelijkheden zoals bestandsrechten en SPN's kunnen daardoor breken.

---
id: scenario-verdachte-beheerder-aanmelding-werkstation-onderzoeken
title: Scenario - een beheeraccount meldt zich aan op een gewoon werkstation
category: security
subcategory: Windows, AD en identiteit
description: Een stappenplan met voorbeeldantwoorden voor het onderzoeken van een melding dat een beheeraccount op een werkstation is ingelogd, met events 4624, 4672 en 4688 en een beslismoment voor escalatie.
kind: troubleshooting
platform: Windows 10/11, Windows Server 2016+, Active Directory
version: Voorbeeldscenario; afhankelijk van auditbeleid en logbewaring
difficulty: gevorderd
tech: [PowerShell, Windows, Active Directory, Event Viewer]
tags: [scenario, oefening, verdachte aanmelding, beheeraccount, werkstation, 4624, 4672, 4688, tiering, onderzoek, incident, triage, laterale beweging, logon type, escalatie, uitwerking, diagnosepad, adm account]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-4624-logon-types-lezen-tabel, windows-security-event-ids-4624-4625, windows-auditbeleid-auditpol-4688, ad-tiering-model-admin-hardening, gecompromitteerd-account-afhandelen, incident-ernstniveaus-prioriteitsmatrix]
rights: Het Security-logboek van het werkstation lezen vraagt lokale beheerrechten of Event Log Readers
status: practice
errorcodes: []
source: Microsoft Learn - Windows security (niet live gecontroleerd) | https://learn.microsoft.com/en-us/windows/security/ | general | 2026-12-02
---
## Doel

Dit is een oefenscenario met uitwerking. Het laat zien hoe je van één melding naar een onderbouwde conclusie komt: was dit normaal beheer, een tiering-overtreding of een mogelijke compromittering? Je kunt het gebruiken als training of als basis voor een eigen diagnosepad.

## Het scenario

Een SIEM-regel meldt om 14:32: het Tier 0-beheeraccount `CONTOSO\adm-pvanderberg` heeft zich interactief aangemeld op werkstation `PC-0412` in de afdeling Verkoop. De regel is bedoeld voor beheeraccounts die buiten hun tier inloggen. Je krijgt het werkstation en het account om te onderzoeken.

## Stappen en wat je zoekt

| Stap | Vraag | Waar | Wat je verwacht te vinden |
| --- | --- | --- | --- |
| 1 | Klopt de melding? | 4624 op `PC-0412` rond 14:32 | Account, logon type, bronadres |
| 2 | Hoe is er ingelogd? | Logon Type | Type 2 (console) of 10 (RDP) wijst op interactief gebruik |
| 3 | Met welke rechten? | 4672 met hetzelfde Logon ID | Speciale rechten toegekend aan een beheeraccount is normaal bij beheer, maar vraagt verklaring |
| 4 | Wat is er gestart? | 4688 (procescreatie) na de aanmelding | Beheertools, of iets onverwachts |
| 5 | Is er een verklaring? | Ticket of wijziging, beheerder zelf | Een gepland werk, of niets |
| 6 | Is er uitbreiding? | 4624 op andere machines met dit account vanaf `PC-0412` | Verdere aanmeldingen wijzen op laterale beweging |

## Commando's

Aanmeldingen van het account op de werkstation in het relevante tijdvenster:

```powershell safe admin
$start = Get-Date '2026-12-02 14:00'
$eind  = Get-Date '2026-12-02 15:00'
Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4624,4672; StartTime=$start; EndTime=$eind } |
    ForEach-Object {
        $x = [xml]$_.ToXml(); $d = @{}
        $x.Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
        if (($d.TargetUserName -eq 'adm-pvanderberg') -or ($d.SubjectUserName -eq 'adm-pvanderberg')) {
            [pscustomobject]@{ Tijd=$_.TimeCreated; Id=$_.Id; Type=$d.LogonType; Bron=$d.IpAddress; LogonId=$d.TargetLogonId }
        }
    } | Sort-Object Tijd
```

Processen die onder dat account zijn gestart (alleen mogelijk als procescreatie wordt gelogd):

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4688; StartTime=$start; EndTime=$eind } |
    ForEach-Object {
        $x = [xml]$_.ToXml(); $d = @{}
        $x.Event.EventData.Data | ForEach-Object { $d[$_.Name] = $_.'#text' }
        if ($d.SubjectUserName -eq 'adm-pvanderberg') { [pscustomobject]@{ Tijd=$_.TimeCreated; Proces=$d.NewProcessName; Ouder=$d.ParentProcessName } }
    } | Sort-Object Tijd
```

## Uitwerking van een mogelijk verloop

1. **Stap 1 en 2**: 4624 type 10 vanaf IP `10.10.20.15` (het beheernetwerk). Een beheerder verbindt dus via RDP vanaf een beheerlaptop.
2. **Stap 3**: 4672 volgt direct; het account heeft beheerrechten op het werkstation.
3. **Stap 4**: de processen zijn `mmc.exe` en `cmd.exe`, geen onbekende uitvoerbestanden.
4. **Stap 5**: de beheerder vertelt dat hij een gebruiker hielp met een printerprobleem en daarbij zijn Tier 0-account gebruikte omdat zijn gewone beheeraccount geen rechten had.
5. **Stap 6**: geen aanvullende aanmeldingen vanaf `PC-0412`.

**Conclusie:** geen compromittering, wel een overtreding van het tiermodel: een Tier 0-account is op een Tier 2-machine gebruikt. Op die machine kunnen nu referenties in het geheugen staan.

## Aanbevolen vervolg

- Het werkstation herstarten of opnieuw installeren volgens beleid, en overwegen het wachtwoord van het account te wijzigen.
- De beheerder een Tier 2-beheeraccount geven en uitleggen waarom.
- Een controle toevoegen die dit patroon in de toekomst automatisch signaleert.

## Veelvoorkomende fouten

- **Direct paniek of direct afwijzen.** Beide zijn onderbouwing nodig; kijk eerst naar bron en gedrag.
- **Alleen 4624 bekijken.** Zonder 4688 weet je niet wat er is gedaan.
- **Het account niet laten wijzigen.** Een mogelijk blootgesteld wachtwoord moet worden vervangen.
- **Geen terugkoppeling.** Zonder gesprek met de beheerder herhaalt het zich.

## Controle achteraf

1. De conclusie, bewijs en acties staan in het incident- of ticketsysteem.
2. Het account en de machine zijn behandeld volgens het beleid.
3. De regel of procedure is bijgewerkt om dit patroon sneller te kunnen herkennen.

## Waarschuwingen

> [!LET OP] Behandel een melding altijd eerst als mogelijk echt. Wacht niet met het inperken (account uitschakelen, sessies beëindigen) als je een afwijkend gedrag ziet dat je niet kunt verklaren.

---
id: entra-id-protection-risicogebaseerd-aanmelden-concept
title: Microsoft Entra ID Protection - risicosignalen en risicogebaseerd toegangsbeleid
category: security
subcategory: Windows, AD en identiteit
description: Wat Entra ID Protection meet (risicovolle aanmeldingen en gebruikers), hoe risiconiveaus worden gebruikt in Conditional Access en hoe je met een veilige aanpak begint.
kind: concept
platform: Microsoft Entra ID
version: Vereist een licentie met Entra ID Protection (doorgaans Entra ID P2); controleer actuele licentie-eisen
difficulty: gevorderd
tech: [Microsoft Entra ID, Conditional Access, Microsoft Graph PowerShell]
tags: [entra id protection, risky users, risky sign-ins, risicovolle gebruikers, risicovolle aanmeldingen, risk level, laag, midden, hoog, conditional access, risicogebaseerd, gelekte referenties, onmogelijke reis, anonieme ip, remediatie, wachtwoord wijzigen, p2]
wp: [B1-K1-W2, B1-K2-W1]
related: [entra-conditional-access-concept, entra-aanmeldlogs-onderzoeken-graph, mfa-authenticatie, gecompromitteerd-account-afhandelen, entra-security-defaults-versus-conditional-access, sspr-self-service-wachtwoordherstel-concept]
rights: Lezen vraagt Security Reader of een vergelijkbare rol; beleid instellen vraagt Conditional Access Administrator
status: general
errorcodes: []
source: Microsoft Learn - What is Microsoft Entra ID Protection (niet live gecontroleerd) | https://learn.microsoft.com/en-us/entra/id-protection/overview-identity-protection | official | 2026-12-02
---
## Doel

**Microsoft Entra ID Protection** analyseert aanmeldingen en gebruikers op tekenen van misbruik en geeft ze een **risiconiveau**. Dat kun je in Conditional Access gebruiken om automatisch extra eisen te stellen of toegang te blokkeren. Zo reageer je op een gestolen account zonder dat een beheerder elke melding handmatig bekijkt.

## Wanneer gebruik je dit?

- Je wilt automatisch reageren op aanmeldingen die afwijken van het normale patroon.
- Je hebt de basisbeveiliging (MFA, Conditional Access) op orde en zoekt een volgende laag.
- Je moet laten zien dat er monitoring bestaat op gecompromitteerde accounts.

## Twee soorten risico

| Soort | Betekenis | Voorbeelden van signalen (volgens Microsoft) |
| --- | --- | --- |
| Aanmeldrisico | Hoe waarschijnlijk is het dat deze aanmelding niet van de echte gebruiker komt | Aanmelding vanaf een anoniem IP, een ongebruikelijke locatie, onmogelijke reistijd, afwijkende eigenschappen |
| Gebruikersrisico | Hoe waarschijnlijk is het dat het account gecompromitteerd is | Gelekte referenties, bevestigde risicovolle aanmeldingen |

Het niveau is **laag**, **gemiddeld** of **hoog**. De werkelijke detecties en hun naam veranderen; zie de Microsoft-documentatie voor de actuele lijst.

## Beleid met risiconiveau

| Doel | Voorbeeldbeleid | Gevolg |
| --- | --- | --- |
| Aanmeldrisico gemiddeld of hoger | Vraag MFA | Gebruiker moet extra verifiëren |
| Gebruikersrisico hoog | Vraag een veilige wachtwoordwijziging | De gebruiker herstelt via SSPR en MFA |
| Gebruikersrisico hoog voor beheerders | Blokkeer of laat een beheerder ingrijpen | Beheerders krijgen strengere behandeling |

> [!INFO] Een beleid dat een veilige wachtwoordwijziging vraagt, werkt alleen goed als SSPR en MFA-registratie op orde zijn. Zie `sspr-self-service-wachtwoordherstel-concept`.

## Commando's

Risicovolle gebruikers opvragen (leesactie, vraagt de juiste licentie en scope):

```powershell safe
Connect-MgGraph -Scopes 'IdentityRiskyUser.Read.All'
Get-MgRiskyUser -Filter "riskState eq 'atRisk'" -All |
    Select-Object UserDisplayName, UserPrincipalName, RiskLevel, RiskState, RiskLastUpdatedDateTime |
    Sort-Object RiskLevel -Descending
```

## Aanpak om te beginnen

1. **Rapportagemodus**: zet beleid in report-only en kijk een paar weken wie getroffen zou worden.
2. **Noodaccounts uitsluiten**: zie `entra-emergency-access-accounts`.
3. **Start met MFA bij gemiddeld aanmeldrisico**, het minst ingrijpende.
4. **Voeg gebruikersrisico toe** met wachtwoordwijziging zodra SSPR en registratie werken.
5. **Maak een proces** voor risicovolle gebruikers die niet vanzelf herstellen: wie belt, wie bevestigt, wie sluit de melding.

## Voorbeeld

In de rapportagemodus blijkt dat een beleid "MFA bij gemiddeld aanmeldrisico" 35 keer per week zou activeren, vooral bij collega's die vanuit het buitenland werken. De beveiligingsbeheerder zet het beleid aan voor alle gebruikers behalve noodaccounts. Een melding "hoog gebruikersrisico" voor een boekhoudmedewerker leidt tot een gesprek: het account bleek in een lijst met gelekte referenties te staan en het wachtwoord is gewijzigd.

## Veelvoorkomende fouten

- **Te strenge beleidsregels zonder rapportage.** Gebruikers raken buitengesloten.
- **Risicomeldingen niet bekijken.** De dienst detecteert, maar iemand moet reageren.
- **Licentie vergeten.** Zonder de juiste licentie ontbreken functies of gegevens.
- **Beleid zonder herstelroute.** Een geblokkeerde gebruiker zonder SSPR moet de helpdesk bellen.

## Controle achteraf

1. De beleidsregels staan aan, uitzonderingen zijn gedocumenteerd.
2. Risicovolle gebruikers worden binnen een afgesproken termijn behandeld.
3. De aanmeldlogs tonen de verwachte MFA-vragen bij risicovolle aanmeldingen.

## Waarschuwingen

> [!WAARSCHUWING] Zet een beleid dat toegang blokkeert nooit direct aan voor alle gebruikers. Test eerst in rapportagemodus en houd een werkend noodaccount bij de hand.
