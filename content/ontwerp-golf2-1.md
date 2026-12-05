---
id: ontwerp-authenticatie-sso-federatie-keuze
title: Authenticatie, SSO en federatie kiezen in een infrastructuurontwerp
category: ontwerp
subcategory: Identity & Access
description: Legt uit hoe je voor een hybride of cloudinfrastructuur kiest tussen wachtwoordsynchronisatie, pass-through authenticatie, federatie en moderne SSO-protocollen.
kind: concept
platform: Windows Server 2022/2025, Microsoft Entra ID, Linux
difficulty: gemiddeld
tech: [Microsoft Entra ID, Active Directory, SAML 2.0, OpenID Connect, Kerberos]
tags: [authenticatie, sso, single-sign-on, federatie, saml, oidc, oauth2, kerberos, entra-id, adfs, identity-provider, ontwerp]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [ontwerp-privileged-access-paw-bastion, ontwerp-dns-split-brain-intern-extern, requirements-verzamelen, technische-risicoanalyse]
status: general
errorcodes: []
source: Microsoft Entra authentication architecture | https://learn.microsoft.com/en-us/entra/identity/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpoverzicht wanneer je een nieuwe identiteitsarchitectuur opzet of een bestaande Active Directory-omgeving koppelt aan SaaS-applicaties en cloudplatformen. Een doordachte keuze tussen authenticatiemethoden voorkomt onnodige complexiteit, verhoogt de beschikbaarheid en vermindert het aantal wachtwoorden voor eindgebruikers.

## Keuzematrix authenticatiemethoden

In hybride Microsoft-omgevingen kies je eerst hoe gebruikers uit on-premises Active Directory (AD) authenticeren tegen Microsoft Entra ID, en daarna welk SSO-protocol applicaties gebruiken.

| Methode / Protocol | Hoe het werkt | Voordelen | Aandachtspunten | Geschikt wanneer |
| --- | --- | --- | --- | --- |
| Password Hash Sync (PHS) | Hash van de wachtwoordhash wordt gesynchroniseerd naar de cloud | Hoge beschikbaarheid, weinig on-premises afhankelijkheid, detectie gelekte wachtwoorden | Wachtwoordbeleid deels afhankelijk van cloudinstellingen | Standaardkeuze voor vrijwel elke hybride organisatie |
| Pass-Through Authentication (PTA) | Lokale agent valideert wachtwoorden live tegen AD | Directe handhaving van on-premises inloguren en AD-beleid | Meerdere PTA-agents nodig voor redundantie | Strenge eis dat wachtwoorden on-premises worden gevalideerd |
| Federatie (AD FS / derde IdP) | Cloud verwijst gebruiker door naar externe Identity Provider | Ondersteunt maatwerkclaims en externe smartcard- of MFA-oplossingen | Hoge beheerlast, extra servers en certificaten nodig | Bestaande externe IdP of specifieke wettelijke eisen |
| OpenID Connect (OIDC) | Modern authenticatieprotocol bovenop OAuth 2.0 met JSON-tokens | Lichtgewicht, mobielvriendelijk, ondersteunt API-delegatie | Oudere bedrijfsapplicaties ondersteunen dit soms niet | Nieuwe webapps, mobiele apps en moderne SaaS |
| SAML 2.0 | XML-gebaseerde federatiestandaard tussen IdP en Service Provider | Breed ondersteund door enterprise SaaS-leveranciers | Certificaatvernieuwing vereist periodiek beheer | Bestaande enterprise SaaS zonder OIDC-ondersteuning |
| Kerberos (on-premises) | Ticket-gebaseerde authenticatie binnen het lokale domein | Naadloze SSO voor fileshares, printservers en interne apps | Vereist directe lijn met domeincontroller (of Cloud Kerberos Trust) | Lokale Windows- en Linux-diensten binnen het bedrijfsnetwerk |

## Ontwerpprincipes voor SSO en federatie

1. **Kies standaard voor PHS + Seamless SSO of Entra-joined apparaten**: federatie met AD FS is alleen nog zinvol bij aantoonbare maatwerkeisen, omdat een storing in AD FS alle cloudtoegang platlegt.
2. **Standaardiseer op één primaire Identity Provider (IdP)**: koppel alle SaaS-applicaties aan dezelfde centrale IdP zodat MFA, Conditional Access en uitdiensttreding op één plek worden afgedwongen.
3. **Geef voorkeur aan OIDC boven SAML 2.0**: kies OIDC voor nieuwe koppelingen en val terug op SAML 2.0 wanneer een leverancier geen OIDC ondersteunt.
4. **Ontwerp met fail-safe beheertoegang**: neem minimaal twee cloud-only break-glass accounts op die buiten federatie en standaard Conditional Access vallen, maar sterk beveiligd zijn met FIDO2-sleutels.

```yaml change
# Ontwerpsjabloon: identiteits- en SSO-architectuur (contoso.nl)
identity_architecture:
  primary_idp: Microsoft Entra ID
  hybrid_signin:
    method: Password Hash Sync (PHS)
    seamless_sso: true
    cloud_kerberos_trust: true
  saas_protocols:
    preferred: OpenID Connect (OIDC)
    fallback: SAML 2.0
    mfa_enforcement: Conditional Access (alle gebruikers)
  applications:
    - name: HR-Portaal
      protocol: OIDC
      redirect_uri: https://hr.contoso.nl/signin-oidc
      scim_provisioning: true
    - name: ERP-Cloud
      protocol: SAML 2.0
      entity_id: https://erp.contoso.nl/saml/metadata
      cert_expiry_alert_days: 60
  resilience:
    break_glass_accounts: 2
    auth_method_break_glass: FIDO2 hardware key
```

> [!VERIFIEER] Functies zoals Conditional Access, geautomatiseerde SCIM-provisioning en Entra ID Protection vereisen specifieke licenties (zoals Entra ID P1 of P2). Controleer vooraf welke licentietier in de klant- of examenomgeving beschikbaar is.

## Voorbeeld

Hieronder staat een typische ontwerpvalidatie waarbij een beheerder op `SRV-SYNC-01` controleert of hybride wachtwoordsynchronisatie actief is en of het OIDC-discovery-eindpunt bereikbaar is.

```text output
[SRV-SYNC-01.contoso.local] Entra Connect Status
Sync Engine Version     : 2.4.18.0
Staging Mode            : False
Password Hash Sync      : Enabled (LastSync: 2026-12-02 10:12:04 UTC)
Pass-Through Auth       : Disabled
Federation              : Disabled

[OIDC Discovery Check] https://login.microsoftonline.com/contoso.nl/v2.0/.well-known/openid-configuration
HTTP Status             : 200 OK
Issuer                  : https://login.microsoftonline.com/11111111-2222-3333-4444-555555555555/v2.0
Token Endpoint          : https://login.microsoftonline.com/11111111-2222-3333-4444-555555555555/oauth2/v2.0/token
```

## Veelvoorkomende fouten

- **AD FS inzetten zonder noodzaak**: dit introduceert extra servers, certificaten en een kritieke single point of failure terwijl PHS eenvoudiger en betrouwbaarder is.
- **Vergeten SAML-certificaten te monitoren**: als een ondertekeningscertificaat verloopt, kunnen gebruikers plotseling niet meer inloggen op gekoppelde SaaS-applicaties.
- **Geen gebruikersbeheer (provisioning) meenemen in het ontwerp**: SSO regelt alleen inloggen; zonder SCIM of lifecycle-proces blijven accounts van vertrokken medewerkers actief in applicaties.
- **Verkeerde UPN-suffix gebruiken**: gebruikers met een niet-routeerbare UPN zoals `gebruiker@contoso.local` krijgen foutmeldingen bij koppeling met clouddiensten.

## Controle achteraf

Controleer op de synchronisatieserver en een domeinwerkplek of de UPN-suffixen overeenkomen met het publieke domein en of hybride authenticatie correct staat ingesteld.

```powershell safe
# Controleer UPN-suffixen in Active Directory en Kerberos-tickets op een werkplek
Get-ADForest | Select-Object Name, UPNSuffixes
klist tgt
```
---
id: ontwerp-privileged-access-paw-bastion
title: Privileged Access architectuur ontwerpen met PAW en bastion
category: ontwerp
subcategory: Beveiliging & Toegangsbeheer
description: Beschrijft hoe je beheertoegang beveiligt met een tieringmodel, Privileged Access Workstations (PAW), bastionhosts en Just-in-Time rechten.
kind: reference
platform: Windows Server 2022/2025, Linux, Microsoft Entra ID
difficulty: gevorderd
tech: [Active Directory, PAW, Bastion, PAM, Tiering]
tags: [privileged-access, paw, bastion, jump-host, tiering, tier-0, pam, jit, ad-security, rdp, ssh, ontwerp]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W2]
related: [ontwerp-authenticatie-sso-federatie-keuze, technische-risicoanalyse, netwerkontwerp-3-tier-collapsed-core, runbook-standaardprocedure-sop-sjabloon]
status: practice
errorcodes: []
source: Microsoft Securing Privileged Access | https://learn.microsoft.com/en-us/security/privileged-access-workstations/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpprincipe wanneer je een veilige beheerarchitectuur opzet voor servers, netwerkapparatuur en Active Directory. Het voorkomt dat een gecompromitteerde kantoorwerkplek via credential theft (zoals Pass-the-Hash of Mimikatz) direct leidt tot overname van het hele domein.

## Enterprise Access Model en tiering

Een robuust Privileged Access ontwerp scheidt beheertaken in strikte vertrouwenslagen (tiers). Beheeraccounts mogen nooit inloggen op een lagere vertrouwenslaag dan waarvoor ze bedoeld zijn.

| Laag (Tier) | Onderdelen | Toegestane beheeraccounts | Beheerbron |
| --- | --- | --- | --- |
| Tier 0 (Control Plane) | Domeincontrollers, PKI, Entra Connect, hypervisor-beheer, PAM-omgeving | Dedicated Tier-0 admin (lid van Protected Users) | Alleen geharde PAW via management-VLAN |
| Tier 1 (Servers & Apps) | Applicatieservers, databases, fileservers, printservers | Dedicated Tier-1 admin (geen Domain Admin) | PAW of beveiligde bastionhost met MFA |
| Tier 2 (Werkplekken) | Laptops, desktops, mobiele apparaten, helpdesktaken | Dedicated Tier-2 helpdesk-admin | Bastion of gescheiden helpdesk-werkplek |
| Dagelijks werk | E-mail, browser, Teams, Office-documenten | Standaard gebruikersaccount zonder adminrechten | Reguliere kantoorwerkplek |

## PAW versus bastionhost in het ontwerp

1. **Privileged Access Workstation (PAW)**: een fysiek of strikt gescheiden gehard werkstation zonder internetbrowsing of e-mail, met schijfversleuteling, applicatie-allowlisting en hardware-MFA. Verplicht voor Tier-0 beheer in volwassen omgevingen.
2. **Bastionhost (jump server)**: een centraal beveiligd toegangspunt in een apart management-VLAN dat RDP- en SSH-sessies naar Tier-1 servers en netwerkapparatuur afhandelt, inclusief MFA en sessielogging.
3. **Just-in-Time (JIT) en Just-Enough-Access (JEA)**: ken hoge rechten niet permanent toe, maar laat beheerders rechten tijdelijk activeren met goedkeuring en registratie (bijvoorbeeld via Entra PIM of een PAM-oplossing).
4. **Netwerkisolatie**: sta beheerpoorten zoals RDP (TCP 3389), WinRM (TCP 5985/5986) en SSH (TCP 22) op servers uitsluitend toe vanaf het PAW- of bastion-subnet.

```yaml change
# Ontwerpsjabloon: Privileged Access firewall- en toegangsmatrix
privileged_access_design:
  management_vlan:
    id: 99
    subnet: 10.20.99.0/24
    bastion_host: BST-MGMT-01.contoso.local (10.20.99.10)
    paw_subnet: 10.20.98.0/24
  access_rules:
    - source: 10.20.98.0/24
      destination: DC-01.contoso.local (10.20.10.5)
      ports: [TCP/3389, TCP/5986]
      mfa_required: true
      allowed_group: GRP-Tier0-Admins
    - source: 10.20.99.10
      destination: 10.20.20.0/24
      ports: [TCP/3389, TCP/22]
      mfa_required: true
      session_recording: true
      allowed_group: GRP-Tier1-Admins
  gpo_restrictions:
    tier1_servers_deny_logon: [GRP-Tier0-Admins]
    tier2_clients_deny_logon: [GRP-Tier0-Admins, GRP-Tier1-Admins]
```

> [!VERIFIEER] Exacte GPO-paden, Windows Defender Application Control (WDAC)-beleid en licenties voor Microsoft Entra PIM of Windows LAPS verschillen per Windows- en licentieversie. Controleer de ondersteunde opties binnen jouw doelomgeving.

## Voorbeeld

Onderstaande uitvoer toont een geslaagde beheersessie vanaf `PAW-ADM-01` via bastion `BST-MGMT-01` naar applicatieserver `APP-01`, terwijl een directe RDP-poging vanaf een kantoorlaptop wordt geblokkeerd.

```text output
[FW-CORE-01 Log]
2026-12-02 09:41:02 ALLOW  SRC=10.20.98.12 (PAW-ADM-01)  DST=10.20.99.10 (BST-MGMT-01) PORT=3389/TCP RULE=MGMT-PAW-TO-BASTION
2026-12-02 09:41:18 ALLOW  SRC=10.20.99.10 (BST-MGMT-01) DST=10.20.20.15 (APP-01)      PORT=22/TCP   RULE=MGMT-BASTION-TO-TIER1
2026-12-02 09:42:05 DENY   SRC=10.20.40.88 (LT-USER-14)  DST=10.20.10.5  (DC-01)       PORT=3389/TCP RULE=DENY-USER-TO-TIER0

[BST-MGMT-01 Audit]
SessionID=9842 User=t1-jansen@contoso.nl MFA=FIDO2 Target=APP-01.contoso.local Recording=Active
```

## Veelvoorkomende fouten

- **Dagelijkse e-mail en browser gebruiken op een PAW of bastion**: één phishinglink op de beheerwerkplek maakt de hele scheiding waardeloos.
- **Domain Admin gebruiken op werkplekken en applicatieservers**: wachtwoordhashes blijven in het geheugen van het eindpunt achter en kunnen daar worden uitgelezen.
- **Alleen een jump server inzetten zonder firewallbeperking**: als servers nog steeds direct via RDP of SSH bereikbaar zijn vanaf gebruikers-VLAN's, wordt het bastion eenvoudig omzeild.
- **Lokale administrator-wachtwoorden hergebruiken**: zonder LAPS geeft één uitgelekt lokaal wachtwoord toegang tot alle werkplekken of servers.

## Controle achteraf

Verifieer in Active Directory dat Tier-0 beheerders lid zijn van de groep `Protected Users` en dat de groep `Domain Admins` minimaal en opgeschoond is.

```powershell safe
# Controleer lidmaatschap van Domain Admins en Protected Users
Get-ADGroupMember -Identity "Domain Admins" | Select-Object Name, SamAccountName
Get-ADGroupMember -Identity "Protected Users" | Select-Object Name, SamAccountName
```
---
id: ontwerp-printarchitectuur-cloud-followme
title: Printarchitectuur ontwerpen met Cloud Print en Follow-Me
category: ontwerp
subcategory: Werkplek & Printing
description: Helpt bij het ontwerpen van een veilige en schaalbare printomgeving met cloud printing, driverloos printen en Follow-Me vrijgave.
kind: concept
platform: Windows Server 2022/2025, Microsoft Universal Print, Platformonafhankelijk
difficulty: gemiddeld
tech: [Microsoft Universal Print, IPP, Follow-Me Printing, Print Server, VLAN]
tags: [printarchitectuur, cloud-print, universal-print, follow-me, pull-printing, printserver, ipp, mfp, badge, werkplekbeheer, ontwerp]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W1]
related: [ontwerp-authenticatie-sso-federatie-keuze, vlan-subnetplan-vlsm, avg-gdpr-privacy-voor-it-beheer, requirements-verzamelen]
status: general
errorcodes: []
source: Microsoft Universal Print documentation | https://learn.microsoft.com/en-us/universal-print/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze ontwerprichtlijn wanneer je een bedrijfsbrede printomgeving inricht of een verouderde printserver wilt moderniseren. Een goed ontwerp voorkomt driverconflicten (zoals PrintNightmare-risico's), verlaagt beheerkosten en beschermt vertrouwelijke documenten via Follow-Me vrijgave.

## Vergelijking van printarchitecturen

Kies de architectuur die past bij het aantal locaties, de hoeveelheid printopdrachten en de mate van cloudadoptie.

| Architectuur | Werking | Voordelen | Nadelen | Beste toepassing |
| --- | --- | --- | --- | --- |
| Direct IP-printen | Werkplek stuurt opdracht rechtstreeks naar IP-adres van printer | Geen centrale server nodig | Lastig centraal te beheren, geen Follow-Me of kostenrapportage | Zeer kleine kantoren met 1 of 2 printers |
| Klassieke Printserver | Centrale Windows/CUPS-server beheert wachtrijen en drivers | Volledige controle binnen LAN, lage latency | Driverbeheer kwetsbaar, vereist VPN of on-premises lijn | Locaties met grote volumes en lokale applicaties |
| Hybrid Cloud Print (Connector) | Cloudprintdienst gekoppeld via lokale connector aan bestaande printers | Geen printerdrivers op werkplekken, werkt met oudere MFP's | Connector-server blijft nodig als single point of failure (maak redundant) | Migratie van bestaande MFP-vloot naar cloudwerkplekken |
| Native Cloud + Follow-Me | MFP registreert direct in de cloud; gebruiker haalt print op met badge of PIN | Volledig serverloos, driverloos via IPP, hoge AVG-veiligheid | Afhankelijk van internetverbinding en geschikte MFP-firmware | Moderne Entra-joined werkplekken en flexkantoren |

## Netwerk, beveiliging en AVG-ontwerpkeuzes

1. **Plaats printers in een apart VLAN**: zet MFP's in een eigen printer-VLAN en sta alleen noodzakelijk verkeer toe (zoals HTTPS/TCP 443 naar de cloudprintdienst of IPPS/TCP 631 vanaf de printserver/connector).
2. **Standaardiseer op Follow-Me (Pull Printing)**: gebruikers printen naar één virtuele wachtrij (`FollowMe-Secure`). De opdracht wordt pas afgedrukt na authenticatie met pasje, QR-code of PIN bij de printer, waardoor vertrouwelijke documenten niet onbeheerd in de uitvoerlade blijven liggen.
3. **Gebruik driverloos printen (IPP/Mopria/Universal Print)**: vermijd fabrikantspecifieke V3-drivers op eindgebruikerswerkplekken om beveiligingslekken en driverconflicten te elimineren.
4. **Stel automatische opruiming (retention) in**: verwijder niet-opgehaalde printopdrachten automatisch na bijvoorbeeld 12 of 24 uur om datalekken en opslagvervuiling te voorkomen.

```yaml change
# Ontwerpsjabloon: Cloud & Follow-Me printarchitectuur (contoso.nl)
print_architecture:
  model: Native Universal Print + Follow-Me Pull Printing
  network:
    printer_vlan: VLAN 30 (10.20.30.0/24)
    allowed_outbound: [TCP/443 naar print.print.microsoft.com]
    block_direct_client_to_printer: true
  virtual_queue:
    name: FollowMe-Contoso
    protocol: IPPS (TLS 1.2+)
    default_duplex: true
    default_color: Zwart-wit (kleur per opdracht kiesbaar)
  security_and_avg:
    release_method: NFC-badge of mobiele QR-code
    unprinted_job_retention_hours: 12
    encryption_at_rest: true
  continuity:
    backup_connector_servers: [PRT-CONN-01, PRT-CONN-02]
```

> [!VERIFIEER] Microsoft Universal Print hanteert een inbegrepen printquotum per gelicentieerde gebruiker; bij hoge printvolumes zijn aanvullende volume-add-ons nodig. Controleer tevens per MFP-model of native Universal Print-firmware ondersteund is of dat een connector vereist blijft.

## Voorbeeld

Hieronder zie je de statuscontrole van een virtuele Follow-Me wachtrij en twee gekoppelde multifunctionele printers in `VLAN 30`.

```text output
[Universal Print / Connector Status - PRT-CONN-01.contoso.local]
Virtual Queue       : FollowMe-Contoso (Status: Ready, Protocol: IPPS)
Retention Policy    : 12 hours (Auto-Purge Enabled)

Registered Devices:
  MFP-BG-01  IP=10.20.30.11  Model=Canon iR-ADV C5840i  Mode=Native Cloud   State=Online
  MFP-V1-02  IP=10.20.30.12  Model=HP LaserJet E78625   Mode=Connector      State=Online
  Last Job   User=m.devries@contoso.nl  Pages=4  Duplex=Yes  ReleasedAt=MFP-V1-02 (Badge)
```

## Veelvoorkomende fouten

- **Printers in hetzelfde subnet als gebruikers of gasten plaatsen**: aanvallers kunnen via onbeveiligde printerpoorten (TCP 9100 of standaard webbeheer) op het bedrijfsnetwerk komen.
- **Eén enkele printconnector inrichten zonder redundantie**: als de connectorserver herstart voor Windows Updates kan niemand op de locatie meer printen.
- **Standaardwachtwoorden op de MFP-webinterface laten staan**: hiermee zijn LDAP-bindaccounts of scan-to-mail gegevens eenvoudig uit te lezen.
- **Geen rekening houden met grote grafische bestanden of labelprinters**: gespecialiseerde label- of CAD-printers werken niet altijd via generieke cloudprint en vereisen soms een lokale uitzondering.

## Controle achteraf

Controleer op een beheerwerkplek of de printerpoort bereikbaar is via versleuteld IPPS of HTTPS en inspecteer de lokale printerwachtrijen.

```powershell safe
# Controleer geïnstalleerde printers en TLS-bereikbaarheid van de printdienst
Get-Printer | Select-Object Name, DriverName, PortName, PrinterStatus
Test-NetConnection -ComputerName print.print.microsoft.com -Port 443
```
---
id: ontwerp-dns-split-brain-intern-extern
title: Split-brain DNS ontwerpen voor interne en externe zones
category: ontwerp
subcategory: Netwerk & Naamresolutie
description: Legt uit hoe je met split-brain DNS dezelfde domeinnaam intern en extern veilig en efficiënt laat resolven zonder onnodig dubbel beheer.
kind: reference
platform: Windows Server 2022/2025, Linux (BIND), Cloud DNS
difficulty: gemiddeld
tech: [DNS, Split-Brain DNS, Active Directory DNS, BIND, Reverse Proxy]
tags: [dns, split-brain, split-horizon, interne-dns, externe-dns, zone, active-directory, cname, a-record, reverse-proxy, netwerkontwerp, ontwerp]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [ontwerp-authenticatie-sso-federatie-keuze, ontwerp-ntp-tijdarchitectuur-infrastructuur, ip-adresplan-sjabloon, migratieplan-opstellen]
status: general
errorcodes: []
source: Microsoft Windows Server DNS Split-Brain deployment | https://learn.microsoft.com/en-us/windows-server/networking/dns/deploy/split-brain-dns-deployment | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik een split-brain (ook wel split-horizon) DNS-ontwerp wanneer interne én externe gebruikers dezelfde FQDN gebruiken (zoals `portal.contoso.nl`), maar intern verkeer rechtstreeks naar een intern IP-adres moet gaan in plaats van via het publieke IP-adres en de firewall (hairpin NAT).

## Vergelijking van DNS-naamgevingsstrategieën

Voordat je split-brain DNS implementeert, bepaal je de verhouding tussen je Active Directory-domeinnaam en je publieke domeinnaam.

| Strategie | Voorbeeldnaam | Voordelen | Nadelen | Aanbeveling |
| --- | --- | --- | --- | --- |
| Subdomein voor AD (aanbevolen) | AD: `ad.contoso.nl`, Web: `contoso.nl` | Geen conflict met publieke website op root-apex, wel geldig publiek domein | Vereist extra UPN-suffix `contoso.nl` voor nette gebruikersnamen | Beste keuze voor vrijwel alle nieuwe ontwerpen |
| Identieke AD- en publieke zone | AD: `contoso.nl`, Web: `contoso.nl` | Gebruikersnaam gelijk aan AD-domein | Root-record `contoso.nl` wijst in AD naar DC's, waardoor externe website lastig bereikbaar is | Vermijden bij nieuwe implementaties |
| Specifieke host-zone (pinpoint zone) | Interne zone alleen voor `portal.contoso.nl` | Overige records van `contoso.nl` blijven automatisch publiek opgelost | Alleen bruikbaar voor losse hostnamen, niet voor tientallen records tegelijk | Ideaal als slechts 1 tot 5 interne services split-brain nodig hebben |
| Niet-routeerbaar domein (legacy) | AD: `contoso.local` | Gescheiden van publieke DNS | Geen publieke TLS-certificaten mogelijk, problemen met mDNS en cloud-UPN | Verouderd; niet meer gebruiken voor nieuwe ontwerpen |

## Ontwerpprincipes voor split-brain DNS

1. **Beperk dubbel recordbeheer met pinpoint zones**: maak op interne DNS-servers alleen een aparte forward lookup zone aan voor de specifieke hostnaam (bijvoorbeeld `portal.contoso.nl`) met een apex A-record naar de interne reverse proxy. Alle andere records zoals `www.contoso.nl` en MX-records worden dan automatisch publiek opgelost.
2. **Houd interne IP-adressen strikt uit publieke zones**: publiceer nooit RFC 1918-adressen (zoals `10.x.x.x`) in de externe DNS-zone; dat lekt interne netwerkinformatie.
3. **Gebruik gelijke TLS-certificaten intern en extern**: omdat de FQDN identiek is (`portal.contoso.nl`), werkt hetzelfde publieke TLS-certificaat zowel op het kantoornetwerk als vanaf thuiswerkplekken.
4. **Houd rekening met VPN en split-tunneling**: documenteer welke DNS-servers VPN-clients gebruiken voor het bedrijfsdomein, zodat interne namen alleen via de interne DNS-resolver gaan.

```yaml change
# Ontwerpsjabloon: recordmatrix split-brain DNS (contoso.nl)
dns_split_brain_matrix:
  ad_domain: ad.contoso.nl
  public_domain: contoso.nl
  records:
    - fqdn: www.contoso.nl
      external_target: 203.0.113.20 (Externe webhost)
      internal_target: Publiek opgelost (geen intern record)
    - fqdn: portal.contoso.nl
      external_target: 203.0.113.10 (WAF / Externe Reverse Proxy)
      internal_target: 10.20.20.10 (Interne Reverse Proxy via pinpoint zone)
    - fqdn: mail.contoso.nl
      external_target: 203.0.113.25 (Publieke mailgateway)
      internal_target: 10.20.20.25 (Interne mailrelay)
    - fqdn: dc-01.ad.contoso.nl
      external_target: Niet gepubliceerd
      internal_target: 10.20.10.5 (Alleen intern bereikbaar)
```

> [!VERIFIEER] Voor geavanceerde split-brain configuraties op één DNS-server gebruikt Windows Server DNS Policies (`Add-DnsServerZoneScope`) en gebruikt Linux BIND `view`-blokken. De exacte commando-syntaxis verschilt per versie en platform.

## Voorbeeld

Onderstaande verificatie laat zien dat `portal.contoso.nl` vanaf de interne DNS-server `10.20.10.5` naar de interne reverse proxy wijst, terwijl een externe resolver het publieke WAF-adres teruggeeft.

```text output
[Interne client -> DC-01 (10.20.10.5)]
Name                 Type   TTL   IPAddress
portal.contoso.nl    A      300   10.20.20.10
www.contoso.nl       A      3600  203.0.113.20

[Externe client -> Publieke resolver (1.1.1.1)]
Name                 Type   TTL   IPAddress
portal.contoso.nl    A      300   203.0.113.10
www.contoso.nl       A      3600  203.0.113.20
```

## Veelvoorkomende fouten

- **Een volledige kopie van de publieke zone intern aanmaken en vergeten bij te werken**: zodra marketing of een leverancier een nieuw extern subdomein toevoegt, kunnen interne medewerkers de site niet bereiken.
- **Het apex-record van `contoso.nl` overschrijven**: bij een AD-domein met dezelfde naam als de website wijst `https://contoso.nl` intern naar de domeincontrollers in plaats van naar de webserver.
- **DNS-caching en TTL vergeten bij migraties**: een hoge TTL (bijvoorbeeld 86400 seconden) zorgt tijdens een DNS-omschakeling voor langdurige onbereikbaarheid.
- **Split-brain toepassen zonder dat de interne applicatie hetzelfde TLS-certificaat serveert**: gebruikers krijgen dan op kantoor certificaatwaarschuwingen.

## Controle achteraf

Vergelijk de DNS-antwoorden rechtstreeks tegen zowel de interne DNS-server als een publieke resolver om te bevestigen dat de scheiding exact klopt.

```powershell safe
# Vergelijk interne en externe naamresolutie voor een split-brain FQDN
Resolve-DnsName -Name portal.contoso.nl -Server 10.20.10.5
Resolve-DnsName -Name portal.contoso.nl -Server 1.1.1.1
```
---
id: ontwerp-ntp-tijdarchitectuur-infrastructuur
title: NTP-tijdarchitectuur ontwerpen voor een IT-infrastructuur
category: ontwerp
subcategory: Infrastructuur & Tijdbeheer
description: Beschrijft een gestructureerde NTP-tijdarchitectuur met stratumlagen, redundantie en veilige synchronisatie voor servers, Active Directory en netwerkapparatuur.
kind: reference
platform: Windows Server 2022/2025, Linux (chrony), Netwerkapparatuur
difficulty: gemiddeld
tech: [NTP, chrony, W32Time, Kerberos, Stratum]
tags: [ntp, tijdsynchronisatie, stratum, chrony, w32time, pdc-emulator, kerberos, logging, siem, infrastructuur, ontwerp, tijdserver]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W1]
related: [ontwerp-dns-split-brain-intern-extern, monitoring-alerting-ontwerp, high-availability-beschikbaarheid-sla-rekenen, disaster-recovery-plan-bcp-sjabloon]
status: general
errorcodes: []
source: RFC 5905 Network Time Protocol Version 4 | https://datatracker.ietf.org/doc/html/rfc5905 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit architectuurontwerp om een consistente en betrouwbare tijdvoorziening op te zetten voor de hele IT-infrastructuur. Nauwkeurige tijdsynchronisatie is essentieel voor Kerberos-authenticatie (standaard maximaal 5 minuten afwijking), certificaatvalidatie, database-replicatie en betrouwbare SIEM-logcorrelatie bij beveiligingsincidenten.

## Stratum-hiërarchie in het ontwerp

NTP werkt in lagen (stratums). Hoe lager het stratumgetal, hoe dichter de tijdbron bij een fysieke atoom- of GPS-klok staat.

| Laag | Rol in de infrastructuur | Voorbeeldcomponent | Tijdbron |
| --- | --- | --- | --- |
| Stratum 0 | Fysieke referentieklok | GPS-ontvanger, DCF77, atoomklok | Hardwarematige referentie |
| Stratum 1 | Primaire externe of eigen hardware-tijdserver | Publieke Stratum-1 server of eigen GPS-appliance | Direct gekoppeld aan Stratum 0 |
| Stratum 2 | Interne centrale NTP-servers (redundant paar) | `NTP-01` en `NTP-02` (Linux met `chrony`) | Minimaal 4 onafhankelijke externe NTP-bronnen |
| Stratum 3 | Infrastructuur- en domeinlaag | `DC-01` (PDC Emulator), hypervisors, switches, firewalls, Linux-servers | Interne `NTP-01` en `NTP-02` |
| Stratum 4 | Overige domeinleden en werkplekken | Overige DC's, lidservers en Windows-clients | Active Directory domeinhiërarchie (NT5DS) |

## Belangrijkste ontwerpprincipes

1. **Gebruik minimaal 4 externe bronnen op de interne NTP-laag**: met 1 of 2 bronnen kan NTP geen defecte klok (falseticker) herkennen. Bij 4 onafhankelijke bronnen blijft de meerderheid betrouwbaar, zelfs als één bron uitvalt of afwijkt.
2. **Centraliseer uitgaand NTP-verkeer (UDP 123)**: sta uitgaand UDP 123 naar internet alleen toe vanaf `NTP-01` en `NTP-02`. Alle interne servers, hypervisors en netwerkapparaten synchroniseren uitsluitend intern.
3. **Configureer de PDC Emulator expliciet en schakel host-tijdsync uit**: bij gevirtualiseerde domeincontrollers moet tijdsynchronisatie via de hypervisor (VMware Tools of Hyper-V Time Synchronization) uit staan om strijdige tijdcorrecties te voorkomen.
4. **Gebruik altijd UTC op servers, firewalls en logplatformen**: voorkom verwarring rond zomer- en wintertijd tijdens incidentonderzoek; alleen werkplekken tonen de lokale tijdzone voor de gebruiker.

```ini change
# /etc/chrony/chrony.conf op interne tijdserver NTP-01 (10.20.10.20)
pool 0.nl.pool.ntp.org iburst maxsources 2
pool 1.nl.pool.ntp.org iburst maxsources 2
server ntp1.example.net iburst

# Alleen interne netwerken mogen tijd opvragen
allow 10.20.0.0/16

# Lokale klok als laatste noodvoorziening bij totale internetuitval
local stratum 10
driftfile /var/lib/chrony/chrony.drift
makestep 1.0 3
```

> [!VERIFIEER] Wanneer versleutelde tijdsynchronisatie met Network Time Security (NTS) vereist is, ondersteunt `chrony` (versie 4.0+) dit standaard met de optie `nts`, terwijl Windows W32Time standaard geen NTS ondersteunt. Controleer de exacte ondersteuning per OS-versie.

## Voorbeeld

Hieronder staat de verwachte statusuitvoer van `chrony` op de interne tijdserver `NTP-01` en de daaropvolgende synchronisatiestatus op de PDC Emulator `DC-01.contoso.local`.

```text output
[NTP-01 (10.20.10.20) - chronyc sources]
MS Name/IP address         Stratum Poll Reach LastRx Last sample
===============================================================================
^* ntp-a.nl.pool.ntp.org         1   6   377    34   -124us[ -141us] +/-   12ms
^+ ntp-b.nl.pool.ntp.org         2   6   377    31   +210us[ +210us] +/-   18ms
^+ ntp-c.nl.pool.ntp.org         2   6   377    36   -089us[ -089us] +/-   15ms
^+ ntp1.example.net              2   6   377    29   +115us[ +115us] +/-   14ms

[DC-01.contoso.local (10.20.10.5) - w32tm /query /status]
Stratum: 3 (secondary reference - syncd by (S)NTP)
Source: 10.20.10.20,0x9
Last Successful Sync Time: 2026-12-02 10:15:44
```

## Veelvoorkomende fouten

- **Hypervisor-tijdsynchronisatie actief laten op een domeincontroller**: als de hostklok afwijkt van het domein ontstaat er een continue tijdssprong, wat Kerberos-fouten veroorzaakt.
- **Slechts één externe NTP-server instellen**: als die ene bron onbereikbaar is of een foutieve tijd afgeeft, raakt de hele infrastructuur synchroon ontregeld.
- **PDC Emulator verplaatsen zonder NTP-configuratie mee te verhuizen**: na een FSMO-roloverdracht moet de nieuwe PDC Emulator opnieuw worden ingesteld op de interne NTP-servers (of via een WMI-gefilterde GPO).
- **Tijdafwijking niet monitoren**: sluipende drift blijft vaak onopgemerkt totdat gebruikers plotseling niet meer kunnen aanmelden of TLS-validatie faalt.

## Controle achteraf

Controleer zowel op de centrale Linux-tijdserver als op de Windows PDC Emulator de actieve tijdbron, het stratum en de gemeten afwijking.

```bash safe
# Controleer bronnen en tijdafwijking op NTP-01
chronyc tracking
chronyc sources
```

```powershell safe
# Controleer synchronisatiestatus en bronnen op de PDC Emulator (DC-01)
w32tm /query /status
w32tm /query /peers
```
