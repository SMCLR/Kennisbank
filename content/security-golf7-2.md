---
id: security-privileged-session-recording-jumpserver
title: Privileged Session Recording en Jumpservers
category: security
subcategory: Toegangsbeheer
description: Beheertoegang tot kritieke servers veilig inrichten via een jumpserver met sessie-opname, toegangsbeperking en auditlogging.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, PAM, Jumpserver, Bastion, Auditing]
tags: [privileged session recording, jumpserver, bastion host, pam, privileged access management, sessie-opname, rdp, ssh, beheertoegang, auditlog, toegangsbeheer, zero standing privilege]
wp: [P2-K2-W1, P2-K2-W2]
related: [zero-trust-netwerksegmentatie-microsegmentatie, entra-conditional-access-concept, security-shadow-credentials-entra-app-consent-risico, security-nis2-zorgplicht-meldplicht-it-beheer]
status: general
errorcodes: []
source: NCSC-NL en Rijksoverheid NIS2-informatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerders met hoge rechten vormen een belangrijk doelwit bij cyberaanvallen. Door beheertoegang uitsluitend via een geharde jumpserver (bastion host) met Privileged Session Recording (PSR) te laten lopen, beperk je het aanvalsoppervlak en maak je elke beheeractie achteraf aantoonbaar controleerbaar voor audits en incidentonderzoek.

## Architectuur en kerncomponenten

Een jumpserver werkt als gecontroleerde toegangspoort tussen de werkplek van de beheerder en kritieke doelservers (zoals domeincontrollers, hypervisors en databases). Direct RDP- of SSH-verkeer vanaf gewone werkplekken naar het server-VLAN wordt op firewallniveau geblokkeerd.

| Component | Functie | Beveiligingsdoel |
| --- | --- | --- |
| Jumpserver / Bastion | Enige toegestane bron voor RDP/SSH/WinRM naar beheer-VLAN | Voorkomt directe laterale beweging vanaf werkplekken |
| MFA en Just-in-Time (JIT) | Tijdelijke activatie van beheerrechten met sterke authenticatie | Beperkt misbruik van gestolen wachtwoorden en vaste rechten |
| PAM-wachtwoordkluis | Injecteert beheercredentials zonder ze aan de gebruiker te tonen | Voorkomt uitlekken en hergebruik van lokale of domein-adminwachtwoorden |
| Session Recording (PSR) | Neemt beeld, toetsaanslagen, commando's en metadata op | Biedt forensisch bewijs, vierogenprincipe en auditspoor |
| Externe WORM-opslag | Schrijft opnames direct weg naar een aparte, onwijzigbare opslag | Voorkomt dat een aanvaller met adminrechten zijn eigen sporen wist |

## Inrichtings- en auditprocedure

Volg onderstaand defensief draaiboek om een jumpserver met sessie-opname beheerst in te richten en periodiek te toetsen.

```text safe
1. Netwerksegmentatie afdwingen
   - Plaats de jumpserver in een apart beheer-VLAN.
   - Sta RDP (3389), SSH (22) en WinRM (5985/5986) naar doelservers uitsluitend toe vanaf het IP-adres van de jumpserver.
   - Blokkeer internettoegang (browser, e-mail, downloads) vanaf de jumpserver.

2. Hardening van de jumpserver
   - Schakel klembord-, printer- en schijfomleiding standaard uit voor RDP-sessies.
   - Verplicht phishing-bestendige MFA voor elke aanmelding op het beheerportaal.
   - Verwijder onnodige software en houd het OS direct up-to-date.

3. Privileged Session Recording en privacy borgen
   - Configureer sessie-opname voor alle Tier-0 en Tier-1 systemen (zoals AD, hypervisors en back-upservers).
   - Stuur opnames en sessielogs direct door naar externe, alleen-toevoegen (WORM) opslag.
   - Leg bewaartermijn, toegangsrechten tot opnames (vierogenprincipe) en OR/privacy-informatie vooraf vast.
```

Met het onderstaande PowerShell-auditcommando controleer je op een Windows-doelserver of binnenkomende RDP-firewallregels inderdaad beperkt zijn tot specifieke beheer-IP-adressen in plaats van `Any`.

```powershell safe
Get-NetFirewallRule -DisplayGroup "Remote Desktop" -Enabled True |
  ForEach-Object {
    $addr = $_ | Get-NetFirewallAddressFilter
    [PSCustomObject]@{
      RuleName      = $_.DisplayName
      Direction     = $_.Direction
      RemoteAddress = ($addr.RemoteAddress -join ", ")
    }
  } | Format-Table -AutoSize
```

## Voorbeeld

Onderstaand voorbeeld toont een samenvatting uit een auditrapport van een PAM-jumpserver na een geplande wijziging op een domeincontroller.

```text output
SessionID       : PSR-2026-1204-0842
Beheerder       : j.vandenberg@bedrijf.intern (MFA: FIDO2)
Ticketnummer    : CHG-48219 (Goedgekeurd door: m.bakker)
Doelsysteem     : DC01.bedrijf.intern (RDP via PAM-BASTION-01)
Start / Einde   : 2026-12-04 09:12:04Z - 2026-12-04 09:26:41Z
Credential      : Vault-injectie (ADM-TIER0-04, rotatie na sessie: OK)
Opname-hash     : SHA256:9f4c2a18e7b1... (opgeslagen op WORM-vault)
Signalen        : 0 geblokkeerde commando's, 0 klembordpogingen
```

## Veelvoorkomende fouten

- **Opnames op de jumpserver zelf bewaren**: Als de jumpserver gecompromitteerd raakt, kan een aanvaller lokale video- en logbestanden wissen.
- **Directe fallback-routes open laten staan**: Een vergeten firewallregel vanaf het kantoor-VLAN naar het server-VLAN ondermijnt de hele jumpserver-architectuur.
- **Gedeelde beheeraccounts zonder persoonlijke aanmelding**: Zonder unieke persoonlijke login voorafgaand aan de sessie blijft onduidelijk wie het gedeelde account gebruikte.
- **Privacy en bewaartermijnen vergeten**: Sessie-opnames bevatten persoonsgegevens van medewerkers en soms gevoelige scherminhoud; zonder duidelijk beleid en toegangsbeperking ontstaan AVG-risico's.

## Controle achteraf

- Test vanaf een gewone gebruikerswerkplek dat directe RDP-, SSH- en WinRM-verbindingen naar doelservers worden geweigerd.
- Voer een testsessie uit via de jumpserver en controleer of gebruikersnaam, ticketreferentie, tijdstempel en opname volledig op de externe opslag verschijnen.
- Verifieer dat een reguliere beheerder de eigen sessie-opname niet kan wijzigen of verwijderen.
---
id: security-purple-red-blue-teaming-uitleg
title: Red Team, Blue Team en Purple Teaming uitgelegd
category: security
subcategory: Incidentrespons
description: Overzicht van de rollen van Red, Blue en Purple Teams om detectie, respons en verdediging aantoonbaar te verbeteren.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, Incidentrespons, SOC, Detectie]
tags: [purple teaming, red teaming, blue teaming, soc, detectie, defensieve oefening, mitre attck, incidentrespons, security testing, dreigingssimulatie, siem, loganalyse]
wp: [P2-K2-W1, P2-K2-W2]
related: [incidentrespons-fasen, security-ransomware-tabletop-beslismomenten, malware-ransomware-incident-procedure, security-privileged-session-recording-jumpserver]
status: general
errorcodes: []
source: NCSC-NL en Rijksoverheid NIS2-informatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties investeren vaak in firewalls, EDR en SIEM, maar weten niet zeker of deze middelen bij een echte aanval op tijd waarschuwen. Dit artikel legt het verschil uit tussen Red, Blue en Purple Teaming en laat zien hoe IT-beheerders en securityteams gestructureerd detectiegaten opsporen en dichten.

## Rollen en samenwerking

De kleurcodering komt uit oefenmethodieken voor informatiebeveiliging. Elke rol kijkt vanuit een ander perspectief naar dezelfde infrastructuur, maar alle rollen werken met expliciete toestemming aan hetzelfde doel: een weerbaardere omgeving.

| Term | Primaire rol | Werkwijze | Belangrijkste resultaat |
| --- | --- | --- | --- |
| Blue Team | Verdedigen, monitoren en reageren | Beheert SIEM, EDR, firewalls, hardening en incidentrespons | Snellere detectie, kortere hersteltijd en betere zichtbaarheid |
| Red Team | Realistische aanvalssimulatie | Bootsen geautoriseerd het gedrag van een aanvaller na richting een vooraf afgesproken doel | Inzicht in ketens van zwakheden in techniek, proces en detectie |
| Purple Team | Gestructureerde samenwerking tussen aanval en verdediging | Voert geautoriseerde testscenario's stap voor stap samen uit met direct overleg | Direct geteste en aangescherpte detectieregels, logbronnen en playbooks |
| Pentest | Gerichte kwetsbaarhedentest | Toetst binnen vaste scope een applicatie of netwerk op technische fouten | Lijst met concrete kwetsbaarheden en hersteladviezen |

## Werkwijze van een Purple Team-sessie

Voor veel middelgrote organisaties levert Purple Teaming sneller meetbare vooruitgang op dan een gesloten Red Team-opdracht, omdat het Blue Team direct meekijkt welke logs wel of niet binnenkomen. Onderstaand stappenplan beschrijft een veilig en beheerst oefenproces.

```text safe
Fase 1: Voorbereiding en scope
- Leg schriftelijke toestemming (Rules of Engagement), testsystemen en stopcriteria vast.
- Kies 3 tot 5 concrete technieken uit een raamwerk zoals MITRE ATT&CK die relevant zijn voor de eigen omgeving.
- Bepaal per scenario vooraf de verwachte uitkomst: geblokkeerd, gealarmeerd, alleen gelogd of onzichtbaar.

Fase 2: Gecontroleerde uitvoering en observatie
- Voer een goedgekeurde, veilige testactie uit op een afgebakende testmachine.
- Controleer direct in EDR, SIEM en Windows/Linux-eventlogs welke sporen zijn vastgelegd.
- Noteer de tijd tussen uitvoering, logontvangst en alarmmelding.

Fase 3: Verbetering en hertest
- Schakel ontbrekende auditpolicies of logbronnen in (bijvoorbeeld PowerShell Script Block Logging).
- Scherp detectieregels aan om echte dreigingen te scheiden van normaal beheerwerk.
- Herhaal het scenario om aan te tonen dat het alarm nu betrouwbaar en zonder ruis afgaat.
```

## Voorbeeld

Na een Purple Team-middag rondom verdacht beheergebruik legt het team de resultaten vast in een beknopte detectiematrix.

```text output
Purple Team Sessieverslag - 2026-12-03 (Testomgeving: LAB-WIN11-02)
--------------------------------------------------------------------
Scenario 1: Nieuwe lokale beheerder toegevoegd via net-commando
  Verwachting : High-alert binnen 5 minuten
  Resultaat   : Alleen gelogd (Event ID 4732), geen SIEM-alert
  Actie       : Detectieregel aangemaakt + playbook gekoppeld
  Hertest     : Alert ontvangen in 1m 40s (GESLAAGD)

Scenario 2: Ongebruikelijke geplande taak op testwerkplek
  Verwachting : Medium-alert in EDR/SIEM
  Resultaat   : Niet zichtbaar (TaskScheduler Operational log niet doorgestuurd)
  Actie       : Logcollector aangepast op werkplek-GPO
  Hertest     : Event ontvangen en alert getriggerd (GESLAAGD)
```

## Veelvoorkomende fouten

- **Red Teaming uitvoeren zonder basislogging**: Als centrale logging, patchbeheer en MFA nog niet op orde zijn, legt een dure simulatie alleen voor de hand liggende basisproblemen bloot.
- **Testen zonder schriftelijke toestemming of scope**: Ongeautoriseerde simulaties kunnen productie verstoren, valse incidentmeldingen veroorzaken en juridische gevolgen hebben.
- **Geen opvolging op gevonden detectiegaten**: Een rapport zonder eigenaar, deadline en hertest leidt niet tot betere beveiliging.
- **Alleen focussen op preventie**: Ook als een tool een actie blokkeert, moet het Blue Team een melding zien zodat een herhaalde poging opvalt.

## Controle achteraf

- Controleer dat elk ontdekt gat uit de oefening is gekoppeld aan een concreet verbeterpunt met eigenaar en hertestdatum.
- Verifieer dat testaccounts, testregels en tijdelijke uitzonderingen na afloop volledig zijn opgeruimd.
- Documenteer de bijgewerkte detectieregels en playbooks in het centrale SOC- of beheerhandboek.
---
id: security-nis2-zorgplicht-meldplicht-it-beheer
title: NIS2 zorgplicht en meldplicht in IT-beheer
category: security
subcategory: Governance en compliance
description: Praktische vertaling van de Europese NIS2-richtlijn naar technische zorgplichtmaatregelen, meldtermijnen en bewijsvoering voor IT-beheerders.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, Governance, Compliance, NIS2]
tags: [nis2, cyberbeveiligingswet, zorgplicht, meldplicht, compliance, governance, incidentmelding, csirt, risicobeheer, ketenbeveiliging, ncsc, audit]
wp: [P2-K1-W1, P2-K2-W2]
related: [avg-gdpr-privacy-voor-it-beheer, incidentrespons-fasen, security-ransomware-tabletop-beslismomenten, security-privileged-session-recording-jumpserver]
status: general
errorcodes: []
source: NCSC-NL en Rijksoverheid NIS2-informatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Europese NIS2-richtlijn verhoogt de eisen voor digitale weerbaarheid bij vitale en belangrijke sectoren, en via keteneisen ook bij hun IT-leveranciers. Dit naslagwerk vertaalt de wettelijke zorgplicht en meldplicht naar concrete taken en bewijsstukken voor IT-beheerders.

> [!VERIFIEER]
> Controleer altijd de actuele Nederlandse implementatiestatus van NIS2 in de Cyberbeveiligingswet (Cbw), de exacte datum van inwerkingtreding, de aangewezen sectorale toezichthouder en de geldende drempelwaarden voor significante incidenten via `rijksoverheid.nl` en `ncsc.nl`.

## Zorgplicht en meldtermijnen

NIS2 rust op twee praktische pijlers voor de IT-operatie: aantoonbare maatregelen vooraf (zorgplicht) en tijdige rapportage bij ernstige verstoringen (meldplicht). Daarnaast geldt een registratieplicht voor organisaties die onder de wet vallen.

| Pijler / Onderdeel | Eisen uit NIS2-kader | Vertaling naar IT-beheer |
| --- | --- | --- |
| Risicobeheer en beleid | Risicoanalyse en beveiligingsbeleid voor netwerk- en informatiesystemen | Actuele asset-inventaris, risico-register en periodieke reviews |
| Incidentafhandeling | Voorkomen, detecteren en afhandelen van incidenten | SIEM/EDR-monitoring, incidentdraaiboeken en oefeningen |
| Bedrijfscontinuiteit | Back-upbeheer, noodherstel en crisisbeheer | Offline of onwijzigbare back-ups, geteste restore-tijden (RTO/RPO) |
| Ketenbeveiliging | Beveiliging van leveranciers en dienstverleners | Beveiligingseisen in SLA's, beperkte leverancierstoegang en logging |
| Toegangsbeheer en MFA | Strikt autorisatiebeheer en meervoudige authenticatie | Least privilege, MFA voor alle beheerders en periodieke rechtencontrole |
| Meldplicht - 24 uur | Vroege waarschuwing bij een significant incident | Snelle inschatting van impact, mogelijke onrechtmatigheid en grensoverschrijding |
| Meldplicht - 72 uur | Incidentmelding met eerste beoordeling | Ernst, impact op diensten en bekende indicatoren van compromittering (IoC) |
| Meldplicht - 1 maand | Eindverslag (of voortgangsverslag bij lopend incident) | Oorzaakanalyse, getroffen maatregelen en structurele verbeteracties |

## Checklist voor IT-beheer en meldprocedure

Een IT-beheerder meldt meestal niet zelfstandig bij een toezichthouder, maar levert de technische feiten aan de CISO, directie of jurist. Onderstaande checklist borgt dat die informatie binnen enkele uren beschikbaar is.

```text safe
1. Aantoonbare zorgplicht (bewijsvoering op orde)
   - Houd een actueel overzicht bij van kritieke systemen, eigenaren en gekoppelde leveranciers.
   - Documenteer patchbeleid, kwetsbaarhedenbeheer en MFA-dekking met maandelijkse statusrapporten.
   - Bewaar verslagen van back-uphersteltesten en tabletop-oefeningen met datum en verbeterpunten.

2. Voorbereiding op de 24-uurs meldplicht
   - Leg vooraf vast wie intern beslist of een incident significant is (CISO, directie, Juridische Zaken).
   - Noteer contactgegevens en meldportalen van sectoraal CSIRT, toezichthouder en Autoriteit Persoonsgegevens.
   - Richt een vaste incidenttijdlijn in zodat tijdstempels (detectie, isolatie, impact) direct vaststaan.

3. Onderscheid met AVG-meldplicht
   - Controleer bij elk security-incident afzonderlijk of er ook persoonsgegevens zijn gelekt.
   - Een incident kan zowel onder NIS2 (dienstverlening) als onder de AVG (persoonsgegevens, 72 uur) vallen.
```

## Voorbeeld

Hieronder staat een voorbeeldsamenvatting die IT-beheer binnen 6 uur na detectie aanlevert aan het crisisteam voor de 24-uurs vroege waarschuwing.

```text output
NIS2 Technische Voorzet - Vroege Waarschuwing (Intern)
-------------------------------------------------------
Incident-ID         : INC-2026-0412
Tijdstip detectie   : 2026-12-05 07:18 CET (alert in SIEM/EDR)
Getroffen dienst    : Klantportaal en orderverwerking (uitval > 4 uur)
Vermoedelijke aard  : Ongeautoriseerde toegang via gecompromitteerd beheeraccount
Grensoverschrijdend : Mogelijk (externe cloudkoppeling in EU-regio)
Directe maatregelen : Account geblokkeerd, sessietokens ingetrokken, segment geisoleerd
Volgende update     : 2026-12-05 15:00 CET (voorbereiding 72-uurs rapportage)
```

## Veelvoorkomende fouten

- **Denken dat NIS2 alleen voor grote multinationals geldt**: Ook middelgrote organisaties in aangewezen sectoren en IT-leveranciers in de keten krijgen te maken met directe of contractuele NIS2-eisen.
- **Maatregelen wel uitvoeren maar niet vastleggen**: Zonder logs, testverslagen en gedateerde beslissingen is zorgplicht tijdens een audit niet aantoonbaar.
- **Wachten met intern escaleren tot de volledige oorzaak bekend is**: De 24-uurs vroege waarschuwing is juist bedoeld voor eerste signalering terwijl het onderzoek nog loopt.
- **NIS2 en AVG door elkaar halen**: De meldroutes, beoordelingscriteria en toezichthouders verschillen per wet en moeten apart worden getoetst.

## Controle achteraf

- Controleer of de interne escalatielijst met namen, telefoonnummers en vervangers buiten het eigen netwerk bereikbaar is.
- Verifieer dat elk zorgplichtdomein uit de tabel gekoppeld is aan een verantwoordelijke eigenaar en een aantoonbaar bewijsstuk.
- Plan minstens eenmaal per jaar een test van de meldroute om te controleren of technische feiten binnen 24 uur op tafel liggen.
---
id: security-shadow-credentials-entra-app-consent-risico
title: Shadow Credentials en Entra App Consent-risico beheersen
category: security
subcategory: Toegangsbeheer
description: Herkennen en mitigeren van risico's rond onbeheerde sleutels op accounts en ongecontroleerde OAuth-app-toestemmingen in Microsoft Entra ID.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Security, Entra ID, IAM, OAuth, Active Directory]
tags: [shadow credentials, entra id, app consent, oauth, enterprise applications, keycredential, consent phishing, iam, toegangsbeheer, admin consent workflow, api permissions, audit]
wp: [P2-K2-W1, P2-K2-W2]
related: [entra-conditional-access-concept, security-privileged-session-recording-jumpserver, zero-trust-netwerksegmentatie-microsegmentatie, security-purple-red-blue-teaming-uitleg]
status: general
errorcodes: []
source: NCSC-NL en Rijksoverheid NIS2-informatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne aanvallen op identiteiten richten zich niet alleen op wachtwoorden, maar ook op alternatieve aanmeldmiddelen en applicatierechten. Dit artikel legt uit hoe Shadow Credentials en ongewenste OAuth App Consent-toestemmingen werken vanuit defensief oogpunt, en hoe je ze in Microsoft Entra ID en Active Directory opspoort en voorkomt.

## Risico-overzicht en verdedigingslagen

Zowel bij Shadow Credentials als bij misbruik van App Consent kan een aanvaller toegang behouden zonder dat het wachtwoord van de gebruiker wijzigt en soms zonder dat standaard MFA opnieuw wordt gevraagd.

| Risico | Wat er technisch gebeurt | Waarom het lastig opvalt | Defensieve maatregel |
| --- | --- | --- | --- |
| Shadow Credentials (on-prem AD) | Een extra certificaat of publieke sleutel wordt toegevoegd aan `msDS-KeyCredentialLink` van een account | Wachtwoord blijft ongewijzigd; reguliere wachtwoordreset heft de sleutel niet op | Schrijfrechten op gebruikers- en computerobjecten minimaliseren; wijzigingen op het attribuut loggen (Event ID 5136) |
| App KeyCredentials (Entra ID) | Een extra client secret of certificaat wordt toegevoegd aan een bestaande App Registration | De applicatie lijkt legitiem, maar een extra sleutel biedt stille toegang | Aantal Application Administrators beperken; alerts instellen op `Add service principal credentials` |
| Illicit App Consent (OAuth) | Een gebruiker geeft via een toestemmingsscherm een externe app rechten op e-mail (`Mail.Read`) of bestanden (`Files.Read.All`) | Werkt met geldige OAuth-tokens zonder wachtwoorddiefstal | User Consent uitschakelen en Admin Consent Workflow verplicht stellen |

## Defensieve audit met PowerShell

Onderstaand read-only PowerShell-script gebruikt Microsoft Graph PowerShell om drie cruciale controles uit te voeren: het huidige gebruikers-consentbeleid, gedelegeerde OAuth-toestemmingen en apps met extra sleutels of certificaten. Voer dit uit met een read-only rol zoals Global Reader of Security Reader.

```powershell safe
Connect-MgGraph -Scopes "Policy.Read.All", "Application.Read.All", "DelegatedPermissionGrant.Read.All"

# 1. Controleer of gebruikers zelf apps mogen goedkeuren
Get-MgPolicyAuthorizationPolicy |
  Select-Object DisplayName, @{N="DefaultUserRolePermissions";E={$_.DefaultUserRolePermissions.PermissionGrantPoliciesAssigned -join ", "}}

# 2. Inventariseer actieve gedelegeerde OAuth-toestemmingen met brede rechten
Get-MgOauth2PermissionGrant -All |
  Where-Object { $_.Scope -match "Mail\.|Files\.|Directory\.|User\.ReadWrite" } |
  Select-Object ClientId, ConsentType, PrincipalId, Scope |
  Format-Table -AutoSize

# 3. Controleer applicaties met meerdere secrets of certificaten
Get-MgApplication -All |
  Where-Object { ($_.PasswordCredentials.Count + $_.KeyCredentials.Count) -gt 1 } |
  Select-Object DisplayName, AppId,
    @{N="Secrets";E={$_.PasswordCredentials.Count}},
    @{N="Certs";E={$_.KeyCredentials.Count}} |
  Format-Table -AutoSize
```

## Voorbeeld

Een voorbeelduitvoer van de defensieve audit laat zien hoe een te ruim consentbeleid en een verdachte app-toestemming direct zichtbaar worden.

```text output
DisplayName          DefaultUserRolePermissions
-----------          --------------------------
Authorization Policy ManagePermissionGrantsForSelf.microsoft-user-default-legacy

ClientId                             ConsentType PrincipalId                          Scope
--------                             ----------- -----------                          -----
7a8c210e-4f19-4c22-91b0-3e51a2094412 Principal   44d19a2b-82cc-4f10-91a4-91b3112200ef Mail.Read Files.Read.All offline_access

DisplayName             AppId                                Secrets Certs
-----------             -----                                ------- -----
HR-Sync-Connector-Prod  91f2a301-12aa-4d88-b310-6a781c041299       2     1
```

In dit voorbeeld moet `microsoft-user-default-legacy` worden vervangen door een strikter beleid (geen vrije User Consent), moet de onbekende app met `Mail.Read` en `offline_access` direct worden onderzocht en ingetrokken, en moet de tweede secret op `HR-Sync-Connector-Prod` worden geverifieerd bij de applicatie-eigenaar.

## Veelvoorkomende fouten

- **User Consent open laten voor gemak**: Eén klik van een medewerker op een kwaadaardige OAuth-link kan directe leestoegang geven tot de volledige mailbox en OneDrive.
- **Alleen het wachtwoord resetten bij een vermoedelijk incident**: Zowel actieve OAuth-tokens als toegevoegde KeyCredentials of AD `msDS-KeyCredentialLink`-waarden blijven geldig tot ze expliciet worden ingetrokken of verwijderd.
- **Te veel eigenaren (Owners) op Enterprise Applications**: Een app-eigenaar zonder adminrol kan toch nieuwe secrets of certificaten toevoegen aan een krachtige applicatie.
- **Geen alerting op sleutelwijzigingen**: Zonder melding op Entra Audit Logs (`Update application - Certificates and secrets management`) blijft een toegevoegde sleutel maanden onopgemerkt.

## Controle achteraf

- Verifieer in het Entra-beheercentrum dat gebruikers geen zelfstandige toestemming meer kunnen geven voor apps met gevoelige rechten en dat de Admin Consent Workflow actief is.
- Controleer dat ongebruikte of onbekende Enterprise Applications zijn uitgeschakeld en dat hun OAuth-grants en verversingstokens zijn ingetrokken.
- Bevestig dat SIEM-alerts actief zijn voor wijzigingen in `msDS-KeyCredentialLink` (on-premises AD) en voor het toevoegen van secrets of certificaten aan Entra-applicaties.
---
id: security-ransomware-tabletop-beslismomenten
title: Ransomware Tabletop-oefening en beslismomenten
category: security
subcategory: Incidentrespons
description: Structureren van een ransomware tabletop-oefening met heldere beslismomenten, rollen en escalatiepaden voor IT-beheer en crisismanagement.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Security, Incidentrespons, Ransomware, Crisismanagement]
tags: [ransomware, tabletop oefening, beslismomenten, crisismanagement, incidentrespons, isolatie, backup herstel, communicatieplan, escalatie, business continuity, draaiboek, ncsc]
wp: [P2-K2-W2, P2-K1-W1]
related: [malware-ransomware-incident-procedure, incidentrespons-fasen, security-nis2-zorgplicht-meldplicht-it-beheer, security-purple-red-blue-teaming-uitleg]
status: general
errorcodes: []
source: NCSC-NL en Rijksoverheid NIS2-informatie | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een echte ransomware-aanval lopen technische beslissingen, juridische verplichtingen en bedrijfsbelangen snel door elkaar. Met een gestructureerde tabletop-oefening trainen IT-beheerders, CISO en directie de belangrijkste beslismomenten vooraf, zonder productiesystemen te verstoren.

## Kritieke beslismomenten tijdens een ransomware-incident

Een tabletop-oefening draait niet om techniek alleen, maar om tijdige keuzes met onvolledige informatie. Onderstaande beslismomenten moeten in elk ransomware-scenario expliciet worden geoefend.

| Moment | Kernbesluit | Verantwoordelijke | Risico bij uitstel of foute keuze |
| --- | --- | --- | --- |
| T+15 min | Netwerksegmenten, VPN of internetkoppeling isoleren | IT-beheer / Incident Commander | Verdere verspreiding naar domeincontrollers en back-upsystemen |
| T+1 uur | Crisisteam activeren en uitwijkcommunicatie starten | Crisismanager / Directie | Communicatie via gecompromitteerde e-mail of Teams lekt naar aanvaller |
| T+3 uur | Forensisch bewijs veiligstellen versus direct herinstalleren | Incident Response / CISO | Bewijs en toegangsvector gaan verloren, waardoor herinfectie dreigt |
| T+6 tot 24 uur | Beoordelen van meldplichten (AVG, NIS2, politie, cyberverzekeraar) | Directie / Juridisch / FG | Overschrijden van wettelijke meldtermijnen of verlies van verzekeringsdekking |
| T+24 uur | Standpunt over contact of losgeld en externe communicatie | Directie (met IR-advies) | Betalen biedt geen garantie op werkende decryptie of verwijdering van gestolen data |
| Herstelfase | Volgorde van clean-room herstel (identiteit, back-up, kernsystemen) | IT-beheer / Business | Terugzetten van schone back-ups in een nog besmet netwerk |

## Draaiboek voor een tabletop-sessie

Gebruik onderstaand draaiboek om binnen 2 uur een realistische en leerzame oefening te leiden met IT-beheer, management en communicatie.

```text safe
1. Voorbereiding (1 week vooraf)
   - Stel het deelnemersveld vast: IT-beheerder, Incident Commander, CISO, directielid, jurist/communicatie.
   - Zorg dat iedereen het huidige incidentdraaiboek, de contactlijst en de back-uparchitectuur meeneemt.
   - Spreek de spelregels af: geen schuldvraag, wel benoemen welke aannames niet kloppen.

2. Injects tijdens de sessie (90 minuten)
   - Inject 1 (08:10): Servicedesk meldt onleesbare bestanden op twee bestandservers en EDR-alerts op verdachte sessies.
   - Inject 2 (08:45): Een losgeldbrief beweert dat 400 GB aan klantdata is buitgemaakt; e-mail en intranet vallen uit.
   - Inject 3 (09:15): Back-upbeheerder ontdekt dat het primaire beheerpaneel onbereikbaar is, maar immutable cloudkopie bestaat nog.
   - Inject 4 (09:40): Een journalist en een grote klant bellen over geruchten op sociale media.

3. Besluitregistratie per inject
   - Noteer per inject: Welk besluit wordt genomen? Wie mag het tekenen? Welke informatie ontbreekt? Hoe lang duurt uitvoering echt?

4. Evaluatie (30 minuten)
   - Benoem maximaal 5 concrete knelpunten met eigenaar en deadline binnen 30 dagen.
```

## Voorbeeld

Hieronder staat een ingevuld besluitenlogboek na een ransomware tabletop-oefening bij een middelgrote organisatie.

```text output
Tabletop Evaluatielog - Scenario Ransomware (2026-12-01)
--------------------------------------------------------
Besluit 1 (Isolatie)     : IT-beheer mocht kernfirewall niet zelf loskoppelen zonder directie-akkoord.
  Verbeteractie          : Vooraf gemandateerde isolatiecriteria opnemen in draaiboek (eigenaar: CISO).

Besluit 2 (Communicatie) : Geen uitwijkkanaal getest toen Microsoft 365-accounts werden geblokkeerd.
  Verbeteractie          : Offline contactlijst + aparte noodcommunicatie-app inrichten (eigenaar: IT-beheer).

Besluit 3 (Herstel)      : Onduidelijk in welke volgorde AD, DNS en ERP vanaf immutable back-ups terugkomen.
  Verbeteractie          : Clean-room herstelvolgorde uitschrijven en kwartaaltest inplannen (eigenaar: Infra).
```

## Veelvoorkomende fouten

- **Alleen IT laten deelnemen**: Zonder directie, juridisch advies en communicatie blijven vragen over stillegkosten, meldingen en klantcommunicatie onbeantwoord.
- **Ervan uitgaan dat e-mail, wachtwoordkluis en documentatie werken**: Tijdens een ransomware-aanval zijn interne wikis, Teams en wachtwoordbeheer vaak onbereikbaar.
- **Onduidelijk mandaat voor noodisolatie**: Als een beheerder eerst drie managers moet bellen voordat een besmet segment los mag, verliest de organisatie kostbare minuten.
- **Vergeten van datadiefstal (dubbele afpersing)**: Ook met goede back-ups blijft een mogelijke datalek- en meldingsvraag bestaan als gegevens vooraf zijn gekopieerd.

## Controle achteraf

- Controleer dat de vijf belangrijkste verbeteracties uit de oefening zijn vertaald naar een aangepast incidentdraaiboek en geplande testen.
- Verifieer dat papieren of offline kopieën van kritieke telefoonnummers, netwerkdiagrammen en herstelstappen actueel en veilig opgeborgen zijn.
- Plan een vervolgoefening binnen 6 tot 12 maanden om te toetsen of de aangepaste beslismomenten nu soepel verlopen.
