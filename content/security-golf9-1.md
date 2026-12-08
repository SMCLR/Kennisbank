---
id: security-log-integriteit-worm-opslag-tijdstempels
title: Logintegriteit waarborgen met WORM-opslag en tijdstempels
category: security
subcategory: Logging en monitoring
description: Voorkom manipulatie van beveiligingslogs met WORM-opslag, cryptografische hashketens en gesynchroniseerde tijdstempels.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, SIEM, WORM, NTP]
tags: [logintegriteit, worm, immutable storage, hashketen, ntp, tijdstempels, audittrail, siem, forensisch onderzoek, tamper protection]
wp: [P2-K2-W1, P2-K2-W2]
related: [logbeheer-siem-concept, back-ups-beschermen-tegen-ransomware, malware-ransomware-incident-procedure, security-clean-source-principle-herstelomgeving]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beveiligingslogs vormen het belangrijkste bewijsmateriaal tijdens incidentrespons en audits. Aanvallers proberen vaak direct na een inbraak sporen te wissen of logregels aan te passen. Met een combinatie van centrale verzending, WORM-opslag, cryptografische integriteitscontroles en betrouwbare tijdstempels blijven logbestanden aantoonbaar ongewijzigd en bruikbaar voor forensisch onderzoek.

## Bouwstenen voor betrouwbare logintegriteit

Lokale logs op een server of werkstation zijn kwetsbaar zodra een aanvaller beheerrechten verkrijgt. Daarom moeten logs vrijwel realtime worden doorgestuurd naar een gescheiden logomgeving met strikte functiescheiding.

| Maatregel | Doel | Bescherming tegen |
| :--- | :--- | :--- |
| Centrale logforwarding over TLS | Logs direct buiten het bronsysteem opslaan | Lokaal wissen van Event Logs of syslog |
| WORM-opslag (Write Once, Read Many) | Retentieblokkering op opslagniveau afdwingen | Overschrijven of verwijderen met adminrechten |
| Hashketen of digitale handtekening | Elke logbatch cryptografisch koppelen aan de vorige | Onopgemerkt aanpassen of weglaten van regels |
| Geauthenticeerde NTP-tijdsynchronisatie | Eenduidige UTC-tijd op alle systemen afdwingen | Verwarrende tijdlijnen bij incidentcorrelatie |
| Functiescheiding (Separation of Duties) | Systeembeheerder heeft geen wijzigrecht op logarchief | Misbruik van gecompromitteerde beheeraccounts |

WORM-opslag wordt in de praktijk vaak ingericht met Object Lock in Compliance-modus of speciale archiefopslag met een onomkeerbare bewaartermijn. In combinatie met UTC-tijdstempels (`ISO-8601`) kun je gebeurtenissen van firewalls, identity providers en endpoints exact op dezelfde tijdlijn leggen zonder problemen rond zomertijd of tijdzones.

### Beleidssjabloon voor logintegriteit

```text safe
BELEID LOGINTEGRITEIT EN BEWAARTERMIJN
1. Transport      : Verzend logs realtime via TLS 1.3 met wederzijdse certificaatcontrole.
2. Tijdsbron      : Alle servers synchroniseren met interne NTP-servers (UTC, drift max 100 ms).
3. Opslag         : Kopieer ruwe logs naar WORM-opslag met Object Lock (Compliance-modus).
4. Bewaartermijn  : Minimaal 90 dagen hot in SIEM en 365 dagen onwijzigbaar in archief.
5. Integriteit    : Genereer elk uur een SHA-256 hashketen en sla de ankerhash extern op.
6. Toegangsbeheer : Geen enkele lokale serverbeheerder heeft delete-rechten op het logarchief.
7. Monitoring     : Genereer direct een alert bij loguitval langer dan 15 minuten of NTP-drift.
```

## Voorbeeld

Hieronder zie je de uitvoer van een periodieke integriteitscontrole op een verzegeld logarchief waarbij tijdstempels in UTC en opeenvolgende SHA-256-hashes worden geverifieerd.

```text output
[VERIFY] Archive bucket : sec-logs-worm-prod (Retention: COMPLIANCE until 2027-12-06)
[VERIFY] NTP offset     : +0.004s (stratum 2, source: ntp-core-01.corp.local, TZ: UTC)
[VERIFY] Batch 2026-12-06T18:00Z : sha256=8f4c...91a2 prev=3d10...7b04 STATUS=OK
[VERIFY] Batch 2026-12-06T19:00Z : sha256=c2e9...44f8 prev=8f4c...91a2 STATUS=OK
[VERIFY] Batch 2026-12-06T20:00Z : sha256=5a71...0c3d prev=c2e9...44f8 STATUS=OK
[RESULT] 3/3 batches verified. No gaps, no tampering detected.
```

## Veelvoorkomende fouten

- **WORM in Governance-modus zonder strikte rechten**: Beheerders met een speciale override-rol kunnen de retentie alsnog opheffen, waardoor ransomware of een aanvaller het archief kan wissen.
- **Lokale tijd in plaats van UTC opslaan**: Bij de overgang tussen zomer- en wintertijd ontstaan dubbele of ontbrekende uren, wat forensische correlatie verstoort.
- **Alleen geparseerde SIEM-velden bewaren**: Als een parser een veld mist of verminkt, is het originele bewijsmateriaal kwijt; bewaar altijd ook de ruwe logregels.
- **Geen alerting op stille logbronnen**: Wanneer een logagent wordt gestopt door malware, valt het gebrek aan logs vaak pas weken later op.

## Controle achteraf

- Test of een account met reguliere beheerrechten een gearchiveerd logbestand niet kan verwijderen of verkorten.
- Controleer op drie verschillende bronnen (firewall, domain controller, Linux-server) of het tijdsverschil binnen 100 ms ligt en alle logs een UTC-offset bevatten.
- Voer een proefverificatie uit op de hashketen van de afgelopen 24 uur en controleer of een opzettelijk gewijzigde testkopie direct als `TAMPERED` wordt gedetecteerd.
- Controleer of het tijdelijk stoppen van een logforwarder binnen 15 minuten een waarschuwing oplevert in het monitoringsysteem.
---
id: security-kwetsbaarheid-verhelpen-virtual-patching-waf
title: Kwetsbaarheden tijdelijk mitigeren met virtual patching en WAF
category: security
subcategory: Kwetsbaarhedenbeheer
description: Beperk direct risico bij zero-days of vertraagde updates door aanvalspatronen tijdelijk op een WAF of IPS te blokkeren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, WAF, IPS, Patchmanagement]
tags: [virtual patching, waf, web application firewall, zero-day, cve, compensatiemaatregel, patchmanagement, kwetsbaarhedenbeheer, ips, mitigeren]
wp: [P2-K2-W1, P2-K2-W2]
related: [patchmanagement-procedure, zero-trust-netwerksegmentatie-microsegmentatie, logbeheer-siem-concept, security-derde-partijen-leverancierstoegang-beveiligen]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een kritieke kwetsbaarheid in een webapplicatie of API bekend wordt, is een officiele patch niet altijd direct beschikbaar of veilig uit te rollen. Met virtual patching op een Web Application Firewall (WAF) of Intrusion Prevention System (IPS) blokkeer je het misbruikpad in het netwerkverkeer, zodat je tijd koopt om de echte patch grondig te testen en uit te voeren.

## Werking en fasering van virtual patching

Virtual patching past de kwetsbare applicatiecode zelf niet aan. In plaats daarvan inspecteert de WAF of IPS binnenkomend verkeer en weigert verzoeken die het bekende aanvalspatroon bevatten, zoals SQL-injectie, path traversal of misbruik van een specifieke HTTP-header.

| Fase | Actie | Aandachtspunt |
| :--- | :--- | :--- |
| 1. Analyse | Bepaal de exacte CVE, getroffen URL-paden en aanvalsvector | Controleer of de applicatie daadwerkelijk blootstaat via de WAF |
| 2. Regel opstellen | Activeer een specifieke leveranciersregel of schrijf een maatwerkregel | Beperk de regel tot het geraakte eindpunt om bijwerkingen te beperken |
| 3. Detectiemodus | Draai de regel kort in logging- of monitoringmodus | Meet false positives op legitiem gebruikersverkeer |
| 4. Blokkademodus | Schakel over naar actief blokkeren (`BLOCK`) met heldere statuscode | Monitor foutpercentages (`HTTP 403`) en supportmeldingen |
| 5. Evaluatie en opruimen | Installeer de echte patch en verwijder de tijdelijke regel na verificatie | Voorkom vervuiling van de WAF-regelset door vergeten noodregels |

Gebruik virtual patching uitsluitend als tijdelijke compensatiemaatregel met een vaste vervaldatum in het wijzigingsbeheer. Zodra een definitieve beveiligingsupdate beschikbaar is, blijft regulier patchmanagement verplicht.

### Procedure-sjabloon voor een WAF virtual patch

```text safe
VIRTUAL PATCH CHANGE-SJABLOON
Change-ID       : CHG-SEC-2026-0412
Kwetsbaarheid   : CVE-2026-XXXX (Path Traversal op /api/v1/export)
Risicoscore     : CVSS 9.1 (Kritiek)
Scope           : Alleen host portaal.voorbeeld.nl, pad /api/v1/export*
Regellogica     : Blokkeer verzoeken met '../', '%2e%2e' of dubbele URL-codering in parameter 'file'
Uitrolvolgorde  : 30 minuten DETECT-modus -> controle false positives -> BLOCK-modus
Logging         : Stuur alle WAF-hits met Rule-ID, bron-IP en User-Agent naar SIEM
Vervaldatum     : Maximaal 14 dagen; automatisch escaleren als applicatiepatch uitblijft
Rollbackplan    : Regel terugzetten naar DETECT bij meer dan 1% geblokkeerde geldige sessies
```

## Voorbeeld

Na het activeren van de virtual patch in blokkademodus laat het WAF-log zien dat een verkenningspoging met path traversal wordt tegengehouden terwijl normaal verkeer doorgaat.

```text output
2026-12-06T20:14:09Z waf-edge-01 ACTION=BLOCK RULE=VP-CVE-2026-XXXX
  src_ip=198.51.100.42 host=portaal.voorbeeld.nl method=GET
  uri="/api/v1/export?file=..%2f..%2fetc%2fpasswd"
  http_status=403 matched_token="..%2f" latency_ms=2
2026-12-06T20:14:15Z waf-edge-01 ACTION=ALLOW RULE=NONE
  src_ip=203.0.113.19 host=portaal.voorbeeld.nl method=GET
  uri="/api/v1/export?file=rapport-q4.pdf"
  http_status=200 latency_ms=18
```

## Veelvoorkomende fouten

- **Virtual patching als permanente oplossing beschouwen**: De onderliggende bug blijft aanwezig en kan via intern verkeer of een directe omzeiling van de WAF alsnog worden misbruikt.
- **Alleen op letterlijke tekst filteren zonder normalisatie**: Aanvallers omzeilen simpele regels via URL-encoding, Unicode-varianten of andere HTTP-methoden als de WAF invoer niet eerst decodeert.
- **Direct blokkeren op de hele site zonder testfase**: Een te brede reguliere expressie blokkeert al snel legitieme API-koppelingen of formulierinvoer.
- **Verkeer buiten de WAF vergeten**: Als de achterliggende webserver direct via zijn eigen IP-adres bereikbaar is vanaf internet of een ander segment, wordt de WAF volledig gepasseerd.

## Controle achteraf

- Voer een gecontroleerde testaanvraag uit vanaf een testclient en bevestig dat de WAF deze blokkeert met `HTTP 403` en een bijbehorende logregel in de SIEM.
- Verifieer met functionele rooktests dat normale gebruikersacties op hetzelfde eindpunt zonder foutmelding werken.
- Controleer op de firewall dat rechtstreekse toegang tot de backend-webserver vanaf internet is geblokkeerd en al het verkeer verplicht via de WAF loopt.
- Plan een opvolgtaak met einddatum voor het uitrollen van de definitieve leverancierspatch en het opruimen van de tijdelijke WAF-regel.
---
id: security-byod-risicos-mam-app-protection
title: BYOD-risico's beheersen met MAM en App Protection Policies
category: security
subcategory: Toegangsbeheer
description: Bescherm bedrijfsdata op persoonlijke apparaten zonder volledig MDM-beheer via Mobile Application Management en app-beveiligingsbeleid.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, Intune, MAM, Conditional Access]
tags: [byod, mam, mobile application management, app protection policies, intune, dlp, datalekkage, conditional access, containerisatie, mobiele beveiliging]
wp: [P2-K1-W1, P2-K2-W1]
related: [zero-trust-netwerksegmentatie-microsegmentatie, security-derde-partijen-leverancierstoegang-beveiligen, logbeheer-siem-concept, security-kwetsbaarheid-verhelpen-virtual-patching-waf]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij Bring Your Own Device (BYOD) gebruiken medewerkers hun eigen smartphone of tablet voor e-mail, chat en documenten. Volledig apparaatbeheer (MDM) stuit vaak op privacybezwaren omdat de organisatie dan persoonlijke gegevens of het hele toestel kan inzien of wissen. Met Mobile Application Management (MAM) en App Protection Policies beveilig je uitsluitend de zakelijke apps en data binnen een afgeschermde container.

## MDM versus MAM bij persoonlijke apparaten

Een goed BYOD-ontwerp scheidt zakelijke gegevens strikt van prive-apps, terwijl de medewerker eigenaar blijft van het toestel. Conditional Access dwingt daarbij af dat toegang tot zakelijke clouddiensten alleen lukt vanuit ondersteunde apps waarop het beveiligingsbeleid actief is.

| Kenmerk | Volledig MDM (Apparaatbeheer) | MAM met App Protection Policies |
| :--- | :--- | :--- |
| Registratie van toestel | Verplicht volledig inschrijven bij beheerplatform | Geen volledige apparaatinschrijving nodig (MAM-WE) |
| Scheiding prive en werk | Op apparaat- of profielniveau | Op applicatieniveau via versleutelde app-container |
| Gegevens wissen bij uitdiensttreding | Risico op volledig fabrieksreset van toestel | Alleen selectieve wipe van zakelijke app-data |
| Voorkomen datalekkage (DLP) | Via apparaatprofielen en beperkingen | Knippen, plakken en opslaan beperkt tot beheerde apps |
| Controles op toestelgezondheid | Uitgebreide hardware- en OS-compliance | Minimale OS-versie en blokkade bij jailbreak of root |

Belangrijke risico's bij onbeheerd BYOD zijn automatische cloudback-ups naar prive-accounts, onversleutelde lokale kopieen, verouderde besturingssystemen en toegang via onbekende e-mailclients. Door MAM te koppelen aan Conditional Access voorkom je dat een gebruiker simpelweg de standaard mailapp gebruikt om het beleid te omzeilen.

### Referentiebeleid voor MAM App Protection

```text safe
MAM APP PROTECTION BASELINE (BYOD - IOS EN ANDROID)
1. Doelapps           : Outlook, Teams, OneDrive, Edge (alleen zakelijk account)
2. Gegevensbescherming:
   - Back-up van zakelijke app-data naar iCloud/Google Backup : BLOKKEREN
   - Opslaan van kopieen naar lokale opslag of prive-cloud    : BLOKKEREN
   - Knippen, kopieren en plakken                             : ALLEEN tussen beheerde apps
   - Schermopnames op Android                                 : BLOKKEREN
   - Zakelijke links openen                                   : ALLEEN in beheerde browser
3. Toegangseisen      :
   - App-PIN verplicht (minimaal 6 cijfers, biometrie toegestaan)
   - App-versleuteling ingeschakeld
   - Offline respijtperiode: blokkeer toegang na 72 uur, wipe zakelijke data na 30 dagen
4. Voorwaardelijke start:
   - Blokkeer apparaten met jailbreak of root-toegang
   - Minimale OS-versie handhaven en verouderde builds weigeren
5. Conditional Access : Eis goedgekeurde client-app + actief App Protection Policy + MFA
```

## Voorbeeld

In de evaluatielog van een aanmelding zie je hoe Conditional Access een onbeheerde standaard mailapp weigert en de beheerde app met actief MAM-beleid toelaat.

```text output
[SIGN-IN] user=m.devries@voorbeeld.nl device=iOS-18.1 app="Apple Mail (Native)"
  CA_Policy="Require-MAM-BYOD" -> RESULT=BLOCK (Reason: Unapproved client app)

[SIGN-IN] user=m.devries@voorbeeld.nl device=iOS-18.1 app="Microsoft Outlook"
  MAM_Policy="BYOD-AppProtection-Standard" Jailbreak=False PIN=Enforced
  CA_Policy="Require-MAM-BYOD" -> RESULT=GRANT (App-level DLP active)
```

## Veelvoorkomende fouten

- **MAM instellen zonder Conditional Access**: Het beleid geldt dan wel voor beheerde apps, maar gebruikers kunnen bedrijfsmail nog steeds openen in een onbeheerde browser of standaard mailapp.
- **Prive-cloudback-up vergeten uit te schakelen**: Zakelijke bijlagen en chatgegevens lekken ongemerkt naar het persoonlijke iCloud- of Google-account van de medewerker.
- **Geen vervaltermijn voor offline toegang instellen**: Als een medewerker uit dienst gaat en het toestel in vliegtuigmodus zet, blijven lokale kopieen onbeperkt leesbaar zonder offline wipe-timer.
- **Te strenge meldingen zonder gebruikersinstructie**: Medewerkers proberen omzeilingen te zoeken als niet duidelijk is welke apps zijn goedgekeurd en dat hun privefoto's ongemoeid blijven.

## Controle achteraf

- Test op een persoonlijk testtoestel of inloggen via een niet-goedgekeurde mailapp wordt geblokkeerd door Conditional Access.
- Probeer een bijlage uit een zakelijke e-mail te kopieren naar een prive-notitieapp of op te slaan op lokale opslag en controleer dat de blokkade direct optreedt.
- Voer een selectieve wipe uit op het testaccount en bevestig dat zakelijke e-mail en documenten verdwijnen terwijl persoonlijke apps en foto's volledig intact blijven.
- Controleer in het rapportagedashboard of verouderde OS-versies en gerootte testprofielen een waarschuwing of blokkade krijgen.
---
id: security-derde-partijen-leverancierstoegang-beveiligen
title: Leverancierstoegang en externe beheerders veilig inrichten
category: security
subcategory: Toegangsbeheer
description: Beperk supply-chain- en toegangsrisico's van externe leveranciers met Just-in-Time toegang, MFA, jump hosts en sessieregistratie.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, PAM, MFA, VPN, Hardening]
tags: [leverancierstoegang, third-party access, supply chain, jit, just-in-time, pam, jump host, bastion, sessieregistratie, externe beheerder, least privilege]
wp: [P2-K1-W1, P2-K2-W1, P2-K2-W2]
related: [zero-trust-netwerksegmentatie-microsegmentatie, logbeheer-siem-concept, security-log-integriteit-worm-opslag-tijdstempels, security-byod-risicos-mam-app-protection]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Externe leveranciers en softwarepartners hebben soms toegang nodig voor onderhoud of storingsanalyse. Permanente VPN-tunnels en gedeelde beheeraccounts vormen echter een groot risico voor ketenaanvallen (supply-chain attacks). Met deze procedure richt je leverancierstoegang zo in dat externe partijen uitsluitend tijdelijk, herleidbaar en op de kleinst mogelijke scope kunnen werken.

## Principes voor veilige leverancierstoegang

Leverancierstoegang volgt dezelfde Zero Trust-uitgangspunten als intern beheer, maar met extra nadruk op tijdelijkheid en toezicht. Een extern account staat standaard uit of heeft geen actieve rechten totdat een goedgekeurde aanvraag binnenkomt.

| Beveiligingslaag | Vereiste inrichting | Risico dat wordt verminderd |
| :--- | :--- | :--- |
| Identiteit | Persoonlijk account op naam per externe medewerker | Geen herleidbaarheid bij gedeelde `vendor-admin` accounts |
| Authenticatie | Phishingbestendige MFA afgedwongen via eigen IdP | Misbruik van gelekte wachtwoorden bij de leverancier |
| Toegangsduur | Just-in-Time (JIT) activatie met automatische eindtijd | Permanente open deuren na afronding van onderhoud |
| Netwerkpad | Toegang uitsluitend via geharde jump host of PAM-bastion | Zijwaartse verplaatsing (lateral movement) in het netwerk |
| Controle en audit | Volledige sessie-opname, opdrachtlogging en koppeling aan ticket | Ongeautoriseerde wijzigingen zonder audittrail |

Gebruik waar mogelijk een Privileged Access Management (PAM)-oplossing zodat de leverancier het werkelijke wachtwoord van het doelsysteem niet eens te zien krijgt, maar direct een geautoriseerde sessie opent naar exact een toegewezen server of applicatie.

### Procedure-sjabloon voor externe toegangsaanvraag

```text safe
PROCEDURE LEVERANCIERSTOEGANG (JIT)
1. Aanvraag      : Leverancier dient wijzigings- of incidentticket in met naam, doelserver en reden.
2. Goedkeuring   : Interne systeemeigenaar keurt scope en tijdvenster (maximaal 4 uur) goed.
3. Activatie     : Activeer persoonlijk leveranciersaccount (bijv. ext-j.bakker-erp) via PAM/JIT.
4. Verbinding    : Verbinding loopt via MFA-beveiligde bastion/jump host zonder directe internettoegang.
5. Beperkingen   : Alleen RDP/SSH naar het opgegeven doel-IP; klembord en bestandsoverdracht standaard uit.
6. Registratie   : Schakel sessie-opname en commandologging in; logs gaan realtime naar SIEM.
7. Afsluiting    : Account en firewallregel vervallen automatisch na afloop van het tijdvenster.
8. Nazorg        : Review uitvoeringslog en roteer eventuele tijdelijke credentials direct na afloop.
```

## Voorbeeld

De onderstaande PAM-auditlog toont een goedgekeurde tijdelijke sessie van een externe applicatiebeheerder inclusief automatische beeindiging.

```text output
2026-12-06T13:00:02Z pam-bastion-01 EVENT=JIT_APPROVED ticket=INC-88412
  user=ext-j.bakker-erp approver=l.smit@voorbeeld.nl target=10.24.8.15:22 ttl=120m
2026-12-06T13:02:19Z pam-bastion-01 EVENT=SESSION_START session_id=SES-9921
  user=ext-j.bakker-erp mfa=FIDO2 recording=ENABLED file_transfer=DISABLED
2026-12-06T14:11:44Z pam-bastion-01 EVENT=SESSION_END session_id=SES-9921
  duration=69m commands_logged=14
2026-12-06T14:12:00Z pam-bastion-01 EVENT=JIT_REVOKED user=ext-j.bakker-erp
  status=ACCOUNT_DISABLED
```

## Veelvoorkomende fouten

- **Gedeelde leveranciersaccounts aanmaken**: Bij een incident is niet te achterhalen welke medewerker is ingelogd en bij vertrek van een consultant blijft het gedeelde wachtwoord vaak ongewijzigd.
- **Brede VPN-toegang tot het hele server-VLAN**: Zodra een externe laptop wordt gecompromitteerd, kan malware direct andere servers en domain controllers bereiken.
- **Vergeten accounts na een project uit te zetten**: Zonder automatische vervaldatum hopen inactieve externe accounts met hoge rechten zich snel op.
- **Remote support-tools zonder toezicht toestaan**: Ongecontroleerde agents zoals altijd-aan remote desktop tools omzeilen de interne firewall, MFA en centrale logging.

## Controle achteraf

- Controleer direct na het onderhoudsvenster of het externe account weer de status uitgeschakeld heeft en geen actieve sessies meer openstaan.
- Verifieer dat de sessie-opname en logregels volledig zijn opgeslagen in het centrale logarchief en gekoppeld zijn aan het juiste ticketnummer.
- Voer elk kwartaal een toegangsreview uit op alle externe accounts, firewallregels en VPN-profielen van leveranciers en verwijder overbodige koppelingen.
- Test of een leveranciersaccount vanaf de jump host geen verbinding kan maken met andere servers buiten de goedgekeurde doelsystemen.
---
id: security-clean-source-principle-herstelomgeving
title: Clean Source Principle en geïsoleerde herstelomgeving bij incidenten
category: security
subcategory: Incidentrespons
description: Voorkom herbesmetting tijdens herstel door uitsluitend geverifieerde schone bronnen en een geïsoleerde cleanroom-omgeving te gebruiken.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, Hardening, Backup, Incident Response]
tags: [clean source principle, cleanroom, herstelomgeving, incidentrespons, ransomware, herbesmetting, golden image, isolatie, disaster recovery, verificatie]
wp: [P2-K2-W1, P2-K2-W2]
related: [back-ups-beschermen-tegen-ransomware, malware-ransomware-incident-procedure, security-log-integriteit-worm-opslag-tijdstempels, zero-trust-netwerksegmentatie-microsegmentatie]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een ransomware-aanval of ernstige inbraak willen organisaties zo snel mogelijk weer online komen. Wie echter herstelt vanuit besmette back-ups of op een netwerk waar aanvallers nog persistentie hebben, loopt direct risico op herbesmetting. Het Clean Source Principle en een geisoleerde herstelomgeving (cleanroom) zorgen ervoor dat elk hersteld systeem aantoonbaar schoon en gecontroleerd wordt opgebouwd.

## Wat houdt het Clean Source Principle in

Het Clean Source Principle stelt dat je tijdens wederopbouw alleen componenten mag gebruiken waarvan de herkomst en integriteit onafhankelijk zijn vastgesteld. Dat geldt voor installatiemedia, besturingssystemen, applicatiepakketten, configuratiescripts, identiteitsgegevens en beheerwerkstations.

| Component | Onbetrouwbare bron (vermijden) | Schone bron (toegestaan) |
| :--- | :--- | :--- |
| Besturingssysteem | Image van een gecompromitteerde server | Originele ISO van leverancier met geverifieerde SHA-256 hash |
| Applicaties en binaries | Kopie uit het getroffen productienetwerk | Herbouw vanuit broncode of gesigneerd pakket van leverancier |
| Gebruikersdata | Ongecontroleerde snapshot direct in productie zetten | Onwijzigbare back-up eerst gescand en getest in de cleanroom |
| Beheerwerkstation | Bestaande beheerlaptop uit besmet domein | Nieuw geinstalleerd en gehard beheerwerkstation op schoon segment |
| Accounts en sleutels | Bestaande wachtwoorden en Kerberos-tickets hergebruiken | Volledige wachtwoordreset, nieuwe certificaten en dubbele KRBTGT-reset |

De geisoleerde herstelomgeving (cleanroom) is een gescheiden netwerksegment zonder rechtstreekse route naar de besmette productieomgeving of onbeperkt internet. Hier plaats je herstelde servers eerst in quarantaine om ze te patchen, op achterdeurtjes te scannen en functioneel te testen voordat verkeer weer wordt toegelaten.

### Checklist voor gecontroleerd herstel in een cleanroom

```text safe
CLEANROOM HERSTELCHECKLIST
1. Isolatie       : Richt een apart herstel-VLAN in met standaard deny-all naar het besmette netwerk.
2. Schone basis   : Installeer hypervisor, DNS en identity-services vanaf geverifieerde leveranciersmedia.
3. Sleutelrotatie : Roteer alle beheerwachtwoorden, serviceaccounts, API-sleutels en certificaten.
4. Data-import    : Herstel alleen ruwe data en databases uit immutable back-ups van voor de inbraakdatum.
5. Scannen        : Scan herstelde bestanden en configuraties met actuele EDR- en YARA-regels.
6. Patchen        : Dicht de oorspronkelijke kwetsbaarheid die de aanvaller gebruikte voor binnendringen.
7. Validatie      : Controleer geplande taken, opstartitems, lokale admins en uitgaande verbindingen.
8. Vrijgave       : Promoveer pas naar productie na schriftelijk akkoord van incidentlead en beheer.
```

## Voorbeeld

De onderstaande uitvoer laat een verificatie zien in de cleanroom voordat een herstelde bestandsserver wordt vrijgegeven voor productie.

```text output
[CLEANROOM] Target VM       : srv-files-02-rec (VLAN 990 - Isolated)
[CLEANROOM] Base OS image   : win2022_eval.iso sha256=MATCH (Vendor verified)
[CLEANROOM] Restore point   : 2026-12-01T02:00Z (Immutable snapshot, pre-compromise)
[CLEANROOM] Malware/YARA    : 418,290 files scanned, 0 detections
[CLEANROOM] Persistence     : ScheduledTasks=OK, RunKeys=OK, LocalAdmins=2 (Expected)
[CLEANROOM] Patch status    : CVE-2026-XXXX patched, SMBv1=Disabled, EDR=Active
[DECISION]  READY_FOR_PROMOTION (Approved by IR-Lead)
```

## Veelvoorkomende fouten

- **Volledige server-snapshots klakkeloos terugzetten**: Eventuele webshells, geplande taken of sluimerende malware uit de weken voor de aanval worden dan direct mee teruggezet.
- **Herstellen zonder de oorzaak te dichten**: Als een kwetsbare VPN-appliance of gelekt beheeraccount niet eerst is verholpen, breekt de aanvaller vaak binnen enkele uren opnieuw in.
- **Beheer uitvoeren vanaf een mogelijk besmette laptop**: Gestolen sessietokens of keyloggers op het werkstation van de beheerder geven aanvallers direct toegang tot de nieuwe omgeving.
- **Te vroeg koppelen aan het oude netwerk**: Een tijdelijke firewallregel om "even snel data over te zetten" brengt de isolatie van de cleanroom direct in gevaar.

## Controle achteraf

- Controleer dat alle herstelde systemen in de cleanroom een gedocumenteerde hashverificatie van hun installatiebron en een schone EDR-scanrapportage hebben.
- Bevestig dat de oorzaak van de oorspronkelijke inbraak aantoonbaar is opgelost en dat alle gecompromitteerde credentials en tokens ongeldig zijn gemaakt.
- Monitor herstelde systemen de eerste 30 dagen met verhoogde SIEM-alerting op afwijkende aanmeldingen, nieuwe beheeraccounts en onbekend uitgaand verkeer.
- Leg lessen over hersteltijd (RTO), dataverlies (RPO) en cleanroom-procedures vast in het incidentrapport en werk het disaster-recoveryplan bij.
