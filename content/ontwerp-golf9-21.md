---
id: ontwerp-secure-file-transfer-sftp-mft
title: Veilige bestandsuitwisseling ontwerpen: SFTP, Managed File Transfer (MFT) en API-alternatieven
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerprichtlijnen en keuzematrix om veilige bestandsuitwisseling tussen organisaties in te richten met SFTP, Managed File Transfer (MFT) of event-gedreven API-koppelingen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Integratie]
tags: [sftp, mft, bestandsuitwisseling, pgp, encryptie, api, audittrail, gegevensuitwisseling]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-databescherming-encryptie-at-rest-in-transit, ontwerp-api-gateway-integratiearchitectuur, ontwerp-api-beveiliging-rate-limiting-mtls, ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties wisselen dagelijks gevoelige bestanden uit, zoals loonstroken, patiëntgegevens, incassobatches of gemeentelijke belastingsets. Verouderde protocollen zoals FTP zonder versleuteling of ad-hoc e-mailbijlagen vormen een groot datalekrisico. Een doordacht ontwerp voor veilige bestandsuitwisseling borgt vertrouwelijkheid, integriteit, onweerlegbaarheid en automatische verwerking zonder handmatige fouten.

## Ontwerpprincipes en afwegingen

Bij het kiezen van een uitwisselingspatroon spelen bestandstype, volume, realtime-behoefte en auditvereisten een beslissende rol. Waar SFTP volstaat voor eenvoudige batch-overdrachten, biedt Managed File Transfer (MFT) centrale orkestratie, malware-scanning, gegarandeerde aflevering en een volledige audittrail. Voor gestructureerde data in kleine berichten is een REST- of webhook-API vaak veiliger en beter valideerbaar dan het verplaatsen van platte CSV-bestanden.

| Patroon | Sterke punten | Beperkingen | Geschikt voor |
| --- | --- | --- | --- |
| SFTP (SSH File Transfer) | Breed ondersteund, sterke transportencryptie, eenvoudige sleutelauthenticatie | Beperkte centrale logging, geen ingebouwde workflow of retry-mechanisme | Enkelvoudige batch-koppelingen met externe partners of leveranciers |
| Managed File Transfer (MFT) | Centrale beleidshandhaving, AV/CDR-scan, automatische PGP-encryptie, uitgebreide audittrail | Hogere licentie- en beheerkosten, extra infrastructuurcomponent | Gereguleerde sectoren (zorg, overheid, finance) met veel bestandsstromen |
| Cloud Object Storage (Pre-signed URL) | Hoge schaalbaarheid, directe overdracht zonder tussenserver, tijdgebonden toegang | Vereist nauwkeurig IAM-ontwerp en lifecycle-beleid voor opschoning | Grote mediabestanden, periodieke data-exports naar analytische platforms |
| REST API / Event-gedreven | Directe schema-validatie, realtime verwerking, fijnmazige OAuth 2.0-autorisatie | Ongeschikt voor zeer grote binaire bestanden zonder chunking | Moderne ketenintegraties en gestructureerde transactieberichten |

## Aanpak en sjabloon

Een veilig uitwisselingsontwerp scheidt de ontvangstzone (DMZ) strikt van het interne verwerkingsnetwerk. Bestanden landen in een geïsoleerde landingszone, worden gescand op malware en bestandsformaat, en pas daarna via een pull-mechanisme door een intern proces opgehaald. Pas bij vertrouwelijke persoonsgegevens dubbele beveiliging toe: transportencryptie (SSH/TLS) gecombineerd met bestandsencryptie (OpenPGP) zodat een beheerder van de tussenserver de inhoud niet kan lezen.

```text safe
Ontwerpsjabloon veilige bestandsuitwisseling (MFT / SFTP-landingszone)
1. Classificatie en protocolkeuze:
   - Dataclassificatie : Vertrouwelijk / Bijzondere persoonsgegevens (AVG)
   - Patroon           : MFT-gateway in DMZ (of SFTP met verplichte chroot-jail)
2. Authenticatie en toegang:
   - Alleen SSH-sleutelauthenticatie (Ed25519 of RSA >= 3072 bit), geen wachtwoorden
   - IP-allowlisting op firewall/gateway + periodieke sleutelrotatie (max. 12 maanden)
3. Inhoudsbeveiliging en validatie:
   - Bestandsencryptie : OpenPGP (end-to-end) met ondertekening voor integriteit
   - Scannen in DMZ    : Antimalware + extensie- en MIME-type-validatie (allowlist)
4. Netwerkstroom en retentie:
   - Externe partij -> Push naar DMZ-landingszone (write-only inbox)
   - Intern systeem -> Pull uit gescande staging-zone naar intern netwerk
   - Retentie DMZ   : Automatische verwijdering na succesvolle overdracht (max. 24 uur)
5. Logging en monitoring:
   - Auditlog naar SIEM: tijdstip, account, bestandsnaam, SHA-256-hash, resultaat
   - Alarmering bij mislukte overdracht, afwijkend volume of verlopen sleutel
```

## Voorbeeld

Een Nederlandse thuiszorgorganisatie wisselt wekelijks declaratiebestanden (VECOZO/iWmo) en salarisbatches uit met drie externe ketenpartners. Voorheen gebeurde dit via losse SFTP-accounts op een algemene webserver zonder retentiebeleid. Het nieuwe ontwerp introduceert een centrale MFT-gateway in de DMZ met strikte scheiding tussen ontvangen en ophalen.

```text output
Ketenarchitectuur bestandsuitwisseling (Thuiszorgorganisatie):
- Externe partners (3x) : Push via SFTP (poort 22, Ed25519-key, IP-allowlist)
- DMZ MFT-gateway       : Chroot per partner, write-only inbox, geen leesrechten op outbox anderen
- Automatische pipeline :
  1. Bestand ontvangen -> SHA-256-hash vastleggen in SIEM
  2. Antimalware-scan + controle op toegestane extensie (.xml.pgp / .csv.pgp)
  3. Verplaatsing naar interne staging-map via uitgaande pull vanaf intern integratieplatform
  4. Ontsleuteling met interne PGP-privésleutel (opgeslagen in HSM/Key Vault)
  5. Automatische verwijdering uit DMZ binnen 4 uur na bevestigde verwerking
- Resultaat             : 0 onversleutelde bestanden in DMZ, volledige AVG-audittrail per batch
```

## Veelvoorkomende fouten

- **Wachtwoordauthenticatie toestaan op publieke SFTP-servers**: zonder sleutelauthenticatie en IP-beperking zijn SFTP-endpoints een continu doelwit voor brute-force- en credential-stuffing-aanvallen.
- **Bestanden onbeperkt laten staan in de DMZ**: een landingszone is geen archief; als de DMZ-server wordt gecompromitteerd, liggen maanden aan historische persoonsgegevens direct op straat.
- **Push vanuit de DMZ naar het interne netwerk toestaan**: door een intern systeem bestanden te laten ophalen (pull) voorkom je dat een gecompromitteerde DMZ-host zelf verbindingen mag opbouwen naar interne applicatieservers.
- **Gedeelde mappen gebruiken voor meerdere externe partners**: zonder strikte chroot-isolatie en eigen accounts per partner kan een configuratiefout leiden tot inzage in bestanden van andere organisaties.

## Controle achteraf

- Verifieer dat onversleutelde protocollen (FTP, HTTP, onbeveiligde SMB) volledig zijn geblokkeerd en dat alleen moderne SSH-ciphers en TLS 1.2/1.3 actief zijn.
- Controleer of elke externe partij een eigen account, unieke SSH-sleutel en geïsoleerde map (chroot) heeft zonder toegang tot andere mappen.
- Test de volledige keten inclusief een geweigerd bestand (verkeerde extensie of EICAR-testbestand) en controleer of de melding in het SIEM verschijnt.
- Bevestig dat de automatische opschoning in de DMZ aantoonbaar werkt en dat geen bestanden langer dan de afgesproken retentietermijn blijven staan.
---
id: ontwerp-email-authenticatie-architectuur-bimi
title: E-mailbeveiligingsarchitectuur ontwerpen: SPF, DKIM, DMARC, MTA-STS, TLS-RPT en BIMI
category: ontwerp
subcategory: Securityarchitectuur
description: Samenhangend ontwerp voor uitgaande en inkomende e-mailauthenticatie met SPF, DKIM, DMARC, MTA-STS, TLS-RPT en BIMI tegen spoofing en phishing.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, E-mail]
tags: [spf, dkim, dmarc, mta-sts, tls-rpt, bimi, emailbeveiliging, dns, anti-spoofing]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-emailarchitectuur-m365-relay-beveiliging, ontwerp-dns-beveiliging-rpz-protective-dns, ontwerp-certificaatbeheer-interne-externe-pki, ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

E-mail blijft het primaire aanvalskanaal voor phishing, factuurfraude en identiteitsmisbruik. Zonder technische authenticatie kan elke aanvaller e-mail versturen namens het domein van een organisatie. Een complete e-mailbeveiligingsarchitectuur combineert afzenderauthenticatie (SPF, DKIM, DMARC) met afgedwongen transportversleuteling (MTA-STS, TLS-RPT) en optionele merkherkenning (BIMI).

## Ontwerpprincipes en afwegingen

E-mailbeveiliging werkt als een gelaagd systeem op basis van DNS-records. SPF beperkt welke IP-adressen mogen verzenden, DKIM garandeert cryptografische integriteit van het bericht en DMARC koppelt beide aan het zichtbare `From`-adres met een afdwingbaar beleid (`p=reject`). Omdat SMTP van oorsprong opportunistische TLS gebruikt, voorkomt MTA-STS (of DANE bij DNSSEC-domeinen) dat een aanvaller transportversleuteling kan downgraden.

| Standaard | Functie in het ontwerp | Afhankelijkheid / Voorwaarde | Prioriteit |
| --- | --- | --- | --- |
| SPF | Lijst van geautoriseerde verzendende IP-adressen en mailservers | Maximaal 10 DNS-lookups toegestaan in één SPF-record | Verplicht (basis) |
| DKIM | Cryptografische handtekening over headers en body per verzenddienst | Unieke selector en sleutel (min. 2048-bit RSA) per verzendplatform | Verplicht (basis) |
| DMARC | Alignment-controle op `From`-domein, rapportage (RUA) en beleid (`quarantine`/`reject`) | Werkende SPF en/of DKIM voor alle legitieme verzendbronnen | Verplicht (kern) |
| MTA-STS + TLS-RPT | Afdwingen van gevalideerde TLS-verbinding voor inkomende mail + foutrapportage | HTTPS-beleidsbestand op `mta-sts.<domein>` met geldig TLS-certificaat | Hoog (overheid/zorg verplicht) |
| DANE (TLSA) | TLS-certificaatpinnen via DNSSEC zonder afhankelijkheid van publieke CA's | Volledig getekende DNSSEC-keten op het domein | Hoog (indien DNSSEC actief) |
| BIMI | Weergave van geverifieerd organisatielogo in ondersteunde mailclients | DMARC op `quarantine`/`reject`, SVG Tiny PS-logo en VMC/CMC-certificaat | Optioneel (merkvertrouwen) |

## Aanpak en sjabloon

De uitrol van e-mailauthenticatie verloopt altijd gefaseerd om legitieme mailstromen (zoals nieuwsbrieven, ERP-facturen of zaaksystemen) niet te blokkeren. Begin met inventarisatie van alle verzendbronnen, configureer SPF en DKIM per bron (liefst via eigen subdomeinen voor marketing of bulkmail), zet DMARC eerst op `p=none` met aggregatierapportage (`rua`), en schaal na analyse op naar `p=quarantine` en uiteindelijk `p=reject`. Vergeet niet om ook geparkeerde (niet-mailende) domeinen te beveiligen met `v=spf1 -all` en `v=DMARC1; p=reject;`.

```text safe
DNS-ontwerpsjabloon voor een e-maildomein (voorbeeld.nl)
1. SPF (maximaal 10 DNS-lookups, eindig met -all bij p=reject):
   voorbeeld.nl.              TXT  "v=spf1 include:spf.protection.outlook.com -all"

2. DKIM (eigen selector per verzendbron, 2048-bit sleutels, jaarlijkse rotatie):
   selector1._domainkey.voorbeeld.nl.  CNAME  selector1-voorbeeld-nl._domainkey.tenant.onmicrosoft.com.
   erp2026._domainkey.voorbeeld.nl.    TXT    "v=DKIM1; k=rsa; p=<publieke-sleutel>"

3. DMARC (gefaserde uitrol: p=none -> p=quarantine -> p=reject):
   _dmarc.voorbeeld.nl.       TXT  "v=DMARC1; p=reject; sp=reject; adkim=r; aspf=r; pct=100; rua=mailto:dmarc-rua@voorbeeld.nl"

4. MTA-STS en TLS-RPT (inkomende transportbeveiliging):
   _mta-sts.voorbeeld.nl.     TXT  "v=STSv1; id=2026120101"
   _smtp._tls.voorbeeld.nl.   TXT  "v=TLSRPTv1; rua=mailto:tls-rpt@voorbeeld.nl"
   HTTPS https://mta-sts.voorbeeld.nl/.well-known/mta-sts.txt:
     version: STSv1
     mode: enforce
     mx: voorbeeld-nl.mail.protection.outlook.com
     max_age: 604800

5. BIMI (optioneel na DMARC enforce):
   default._bimi.voorbeeld.nl. TXT "v=BIMI1; l=https://mta-sts.voorbeeld.nl/logo.svg; a=https://mta-sts.voorbeeld.nl/vmc.pem"
```

## Voorbeeld

Een middelgrote Nederlandse gemeente wil voldoen aan de verplichte Pas-Toe-Of-Leg-Uit-standaarden van Forum Standaardisatie (internet.nl-score 100%) en spoofing van aanslagbiljetten voorkomen. Uit inventarisatie blijken naast Microsoft 365 ook een belastingapplicatie en een nieuwsbriefplatform namens het hoofddomein te mailen.

```text output
Fasering e-mailauthenticatie (Gemeente, 650 medewerkers):
- Fase 1 (Week 1-2) : Inventarisatie via DMARC p=none + RUA-analyseplatform
  Gevonden bronnen  : Microsoft 365 (primair), Belastingen-SaaS, Nieuwsbrief-SaaS, 2 vergeten scanners
- Fase 2 (Week 3-4) : Subdomein-scheiding en DKIM
  * Hoofddomein     : Alleen M365 + Belastingen-SaaS (eigen 2048-bit DKIM-selector)
  * Nieuwsbrieven   : Verplaatst naar nieuws.gemeente-voorbeeld.nl (eigen SPF/DKIM/DMARC)
  * Scanners        : Omgezet naar interne SMTP-relay via M365-connector
- Fase 3 (Week 5-6) : Afdwingen en transportbeveiliging
  * DMARC verhoogd  : p=quarantine (2 weken, 0 false positives) -> p=reject; sp=reject
  * MTA-STS         : Mode testing -> enforce (max_age 604800) + TLS-RPT naar SOC-mailbox
  * Geparkeerde domeinen (4x): v=spf1 -all en DMARC p=reject ingesteld
- Resultaat         : 100% score op e-mailstandaarden, spoofing-pogingen direct geweigerd
```

## Veelvoorkomende fouten

- **De limiet van 10 DNS-lookups in SPF overschrijden**: zodra te veel SaaS-diensten met `include:` in één SPF-record staan, retourneert SPF een `PermError` en faalt de controle voor alle afzenders.
- **DMARC direct op `p=reject` zetten zonder rapportagefase**: legitieme applicatiemail van bijvoorbeeld HR-, ERP- of ticketsystemen wordt dan ongemerkt geblokkeerd bij ontvangers.
- **Subdomeinen en geparkeerde domeinen vergeten**: aanvallers misbruiken vaak ongebruikte domeinnamen of subdomeinen zonder `sp=reject` voor geloofwaardige phishingcampagnes.
- **MTA-STS op `enforce` laten staan terwijl MX-records wijzigen**: als het beleidsbestand niet synchroon wordt bijgewerkt met een nieuw MX-record, weigeren andere mailservers mail af te leveren.

## Controle achteraf

- Controleer alle maildomeinen en geparkeerde domeinen via een onafhankelijke test zoals internet.nl of een DNS-validator op SPF-lookup-aantal, DKIM-sleutellengte en DMARC-beleid.
- Verifieer dat DMARC RUA-rapporten en TLS-RPT-rapporten daadwerkelijk binnenkomen en periodiek worden geanalyseerd op nieuwe of ongeautoriseerde verzendbronnen.
- Test of `https://mta-sts.<domein>/.well-known/mta-sts.txt` bereikbaar is via geldig HTTPS zonder redirects en exact overeenkomt met de actieve MX-records.
- Leg een jaarlijks onderhoudsproces vast voor DKIM-sleutelrotatie en het opschonen van vervallen SPF-includes.
---
id: ontwerp-pki-certificaat-automatisering-acme
title: Geautomatiseerd certificaatbeheer ontwerpen met ACME, SCEP en korte geldigheidsduur
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpprincipes en architectuursjabloon voor geautomatiseerde uitgifte en vernieuwing van TLS- en apparaatcertificaten met ACME, SCEP en korte looptijden.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, PKI]
tags: [pki, acme, scep, certificaten, automatisering, tls, clm, korte-looptijd]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-certificaatbeheer-interne-externe-pki, ontwerp-hardware-security-module-hsm-keuze, ontwerp-databescherming-encryptie-at-rest-in-transit, ontwerp-api-beveiliging-rate-limiting-mtls]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verlopen TLS-certificaten behoren nog steeds tot de meest voorkomende oorzaken van ongeplande uitval van websites, API's en VPN-verbindingen. Tegelijk verkorten publieke Certificate Authorities (CA's) de maximale geldigheidsduur van TLS-certificaten stapsgewijs richting 47 dagen. Een ontwerp voor geautomatiseerd certificaatbeheer (Certificate Lifecycle Management, CLM) elimineert handmatige vernieuwing, verlaagt het risico bij sleutelcompromittering en maakt snelle cryptografische wendbaarheid (crypto-agility) mogelijk.

## Ontwerpprincipes en afwegingen

Automatisering vereist de juiste protocolkeuze per type endpoint. Voor webservers, reverse proxies, loadbalancers en Kubernetes-clusters is ACME (RFC 8555) de standaard, zowel publiek als intern via een eigen ACME-server. Voor beheerde werkplekken, mobiele apparaten (MDM) en netwerkapparatuur worden SCEP, EST of platformspecifieke enrollment-mechanismen gebruikt. Korte looptijden verkleinen de schade bij een gelekte privésleutel en verminderen de afhankelijkheid van complexe revocatielijsten (CRL/OCSP).

| Protocol | Doelgroep / Endpoints | Validatiemethode | Voordelen en aandachtspunten |
| --- | --- | --- | --- |
| ACME (HTTP-01) | Publieke webservers en reverse proxies | Tijdelijk token op poort 80 (`/.well-known/acme-challenge/`) | Eenvoudig, maar vereist bereikbare poort 80; ondersteunt geen wildcard-certificaten |
| ACME (DNS-01) | Interne diensten, wildcards, loadbalancers | Tijdelijk `_acme-challenge` TXT-record via DNS-API | Werkt zonder inkomend verkeer, ondersteunt wildcards; vereist beperkte DNS-API-rechten |
| SCEP / NDES | MDM-apparaten (iOS, Android, macOS, Windows), netwerkswitches | Eenmalig challenge-wachtwoord vanuit MDM-connector | Breed ondersteund in MDM; minder veilig zonder strikte MDM-integratie en firewalling |
| EST (RFC 7030) | Moderne netwerkapparatuur, IoT, Linux-servers | TLS-clientcertificaat of mTLS-bootstrap | Modernere opvolger van SCEP met ondersteuning voor ECC en directe sleutelgeneratie |
| Intern ADCS Auto-Enrollment | Windows-domeinservers en -werkplekken | Kerberos / Active Directory machine-account | Naadloos binnen AD-domeinen; werkt niet voor Linux, containers of externe cloud |

## Aanpak en sjabloon

Ontwerp certificaatautomatisering altijd rondom centrale zichtbaarheid (inventarisatie van alle uitgegeven certificaten), automatische vernieuwing op uiterlijk twee derde van de looptijd (bijvoorbeeld op dag 60 bij een looptijd van 90 dagen, of dag 30 bij 47 dagen) en scheiding van DNS-rechten bij DNS-01-validatie. Gebruik bij DNS-01 bij voorkeur een CNAME-delegatie naar een aparte validatiezone, zodat de ACME-client geen schrijfrechten krijgt op de hoofddomeinzone.

```yaml
# Ontwerpsjabloon: Certificate Lifecycle Management (CLM) beleid
clm_architectuur:
  publieke_certificaten:
    protocol: ACMEv2
    validatie: DNS-01 via gedelegeerde zone (_acme-challenge CNAME -> acme.voorbeeld-dns.nl)
    sleuteltype: ECDSA P-256 (fallback RSA-2048 voor legacy)
    looptijd_dagen: 47
    vernieuwingsdrempel_dagen: 15
    caa_records:
      - '0 issue "letsencrypt.org"'
      - '0 issue "digicert.com"'
      - '0 issuewild ";"'
  interne_certificaten:
    servers_en_containers:
      protocol: Interne ACME-server (bijv. Step-CA of EJBCA gekoppeld aan interne PKI)
      looptijd_dagen: 30
      vernieuwingsdrempel_dagen: 10
    werkplekken_en_mdm:
      protocol: SCEP via MDM-connector (alleen geautoriseerde apparaten)
      looptijd_dagen: 365
      sleutelopslag: TPM 2.0 / Secure Enclave (niet exporteerbaar)
  monitoring_en_alarm:
    waarschuwing_dagen_voor_verloop: 14
    kritiek_alarm_dagen_voor_verloop: 7
    centrale_inventaris: Certificate Transparency logs + interne CA-database
```

## Voorbeeld

Een Nederlandse onderwijsinstelling (hogeschool) beheert 140 publieke webapplicaties, een Kubernetes-platform en 3.200 beheerde laptops. Jaarlijks vielen gemiddeld vier diensten uit door handmatig vergeten certificaatvernieuwingen. De instelling ontwerpt een geautomatiseerde CLM-architectuur zonder handmatige CSR-aanvragen.

```text output
CLM-architectuur (Hogeschool, 140 webdiensten + 3.200 endpoints):
- Publieke webdiensten (Reverse Proxy & Kubernetes cert-manager):
  * Protocol      : ACME met DNS-01 via gedelegeerde zone acme-auth.hogeschool.nl
  * Looptijd      : 90 dagen (voorbereid op 47 dagen), automatische vernieuwing bij 30 dagen resttijd
  * CAA-record    : Beperkt tot twee goedgekeurde CA's, uitgifte door overige CA's geblokkeerd
- Interne microservices en beheerinterfaces:
  * Protocol      : Interne ACME-endpoint op private PKI, 30 dagen geldigheid
- Beheerde laptops en wifi (802.1X EAP-TLS):
  * Protocol      : SCEP via Intune/MDM-connector, privésleutel verankerd in TPM 2.0
- Monitoring      : Dagelijkse scan op alle TLS-endpoints + melding in ITSM bij < 14 dagen resttijd
- Resultaat       : 98% van alle certificaten volledig geautomatiseerd; 0 certificaatstoringen in 12 maanden
```

## Veelvoorkomende fouten

- **DNS-API-sleutels met volledige schrijfrechten op het hoofddomein uitgeven**: als een webserver met een ACME-client wordt gehackt, kan de aanvaller alle DNS-records (zoals MX en A) van de hele organisatie aanpassen.
- **Geen reload of herstart van de dienst opnemen na vernieuwing**: het nieuwe certificaat staat wel op schijf, maar de webserver of proxy blijft het oude certificaat uit het geheugen serveren tot het verloopt.
- **SCEP-endpoints zonder restricties aan het internet blootstellen**: een verkeerd geconfigureerde NDES/SCEP-server zonder sterke MDM-validatie kan misbruikt worden om ongeautoriseerde interne certificaten aan te vragen.
- **Alleen op automatisering vertrouwen zonder verloopmonitoring**: een gewijzigde firewallregel of verlopen API-token kan automatische vernieuwing stilzwijgend laten falen; onafhankelijke monitoring blijft noodzakelijk.

## Controle achteraf

- Test de automatische vernieuwing en service-reload (graceful reload) in een acceptatieomgeving en verifieer dat het nieuwe certificaat zonder downtime actief wordt.
- Controleer of DNS CAA-records zijn ingesteld op alle publieke domeinen om ongewenste certificaatuitgifte door niet-goedgekeurde CA's te blokkeren.
- Verifieer dat privésleutels op endpoints niet-exporteerbaar zijn opgeslagen (TPM/HSM waar mogelijk) en strikte bestandsrechten hebben.
- Controleer of alarmering afgaat wanneer een certificaat binnen 14 dagen verloopt en nog niet automatisch is vernieuwd.
---
id: ontwerp-hardware-security-module-hsm-keuze
title: Hardware Security Module (HSM) versus cloud Key Vault kiezen voor sleutelbeveiliging
category: ontwerp
subcategory: Securityarchitectuur
description: Keuzekader en ontwerprichtlijnen om voor cryptografische sleutels te kiezen tussen een softwarematige Key Vault, cloud-HSM of on-premises HSM.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Cryptografie]
tags: [hsm, key-vault, kms, fips-140-3, byok, hyok, sleutelbeheer, cryptografie]
wp: [P2-K1-W1, P2-K1-W2]
related: [ontwerp-databescherming-encryptie-at-rest-in-transit, ontwerp-wachtwoordkluis-enterprise-secretbeheer, ontwerp-certificaatbeheer-interne-externe-pki, ontwerp-pki-certificaat-automatisering-acme]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cryptografische sleutels voor root-CA's, database-encryptie (TDE), code signing en betaalverkeer vormen de kroonjuwelen van een IT-architectuur. Als een privésleutel kan worden gekopieerd vanaf schijf of uit servergeheugen, vervalt de bescherming van alle onderliggende data. Een weloverwogen keuze tussen een standaard cloud Key Vault, een Cloud HSM of een fysieke on-premises HSM voorkomt zowel onderbeveiliging als onnodig hoge kosten en operationele complexiteit.

## Ontwerpprincipes en afwegingen

De kernvraag bij sleutelbeveiliging is waar de sleutel wordt gegenereerd, opgeslagen en gebruikt, en wie theoretisch toegang heeft tot de onderliggende hardware. Een Hardware Security Module (HSM) voert cryptografische bewerkingen uit binnen een fysiek beveiligde (tamper-resistant) module zodat de privésleutel de hardware nooit in platte tekst verlaat. Daarbij maken organisaties onderscheid tussen provider-beheerde sleutels, Customer Managed Keys (CMK/BYOK) en Hold Your Own Key (HYOK).

| Oplossing | FIPS-niveau (typisch) | Sleuteleigendom & Soevereiniteit | Kosten & Beheerlast | Geschikt voor |
| --- | --- | --- | --- | --- |
| Cloud Key Vault / KMS (software-backed) | FIPS 140-2/3 Level 1-2 | Provider beheert onderliggende HSM-infrastructuur | Laag; volledig beheerd, hoge beschikbaarheid | Applicatiesecrets, algemene storage-encryptie, reguliere TLS-sleutels |
| Cloud Key Vault (HSM-backed / Managed HSM) | FIPS 140-2/3 Level 3 | Dedicated HSM-partitie, ondersteuning voor BYOK | Gemiddeld tot hoog; cloud-native API's | Gevoelige cloud-workloads, TDE-hoofdsleutels, gereguleerde SaaS/PaaS |
| Dedicated Cloud HSM (Single-tenant) | FIPS 140-2/3 Level 3 | Volledige controle over HSM-beheer door klant (PKCS#11) | Hoog; eigen firmware-, back-up- en HA-beheer | Eigen CA in de cloud, strenge PCI-DSS of eIDAS-eisen |
| On-premises HSM (fysieke appliance) | FIPS 140-2/3 Level 3 | Volledige fysieke en juridische soevereiniteit (HYOK) | Zeer hoog; 2N-hardware, fysieke kluis, quorum-beheer | Offline Root CA, overheid/defensie, betaalverkeer, strikte HYOK-eisen |

## Aanpak en sjabloon

Kies nooit één HSM-oplossing voor alle sleutels, maar deel sleutels in naar risicoklasse (tiering). Een offline Root CA of code-signing-sleutel vraagt om een fysieke HSM of Managed HSM met M-of-N quorum-autorisatie (bijvoorbeeld 3 van de 5 sleutelbeheerders nodig voor gevoelige acties), terwijl dagelijkse applicatiesecrets beter op hun plek zijn in een reguliere Key Vault. Ontwerp vanaf dag één ook de back-up, redundantie (minimaal twee HSM's over gescheiden locaties) en een disaster-recovery-procedure voor de herstelsleutels.

```text safe
Keuze- en ontwerpsjabloon sleutelbeveiliging (Tiering-model)
1. Classificeer de sleutelsoort:
   - Tier 0 (Kroonjuwelen) : Root CA, Issuing CA, Code Signing, HYOK-hoofdsleutel
     -> Eis: FIPS 140-3 Level 3 HSM + M-of-N quorum-beheer (vier-ogenprincipe)
   - Tier 1 (Bedrijfskritisch): Database TDE-sleutels, M365 CMK, PGP-hoofdsleutels
     -> Eis: Cloud Managed HSM (BYOK) met geautomatiseerde rotatie en auditlogging
   - Tier 2 (Operationeel) : API-tokens, verbindingsstrings, kortlopende TLS-sleutels
     -> Eis: Cloud Key Vault / Enterprise Secret Manager (RBAC + soft-delete)

2. Architectuureisen bij HSM-inzet:
   - Redundantie     : Minimaal 2 HSM-nodes (actief/actief of primair + DR-locatie)
   - Functiescheiding: Security Officer (beheer) strikt gescheiden van Crypto User (gebruik)
   - Back-up         : Versleutelde sleutelback-up verdeeld over M-of-N smartcards in fysieke kluizen
   - Netwerktoegang  : Alleen via private endpoint / dedicated management-VLAN met mTLS
   - Audittrail      : Alle sleuteloperaties en beheeracties realtime naar SIEM
```

## Voorbeeld

Een Nederlandse zorgverzekeraar moderniseert zijn cloudomgeving en moet voldoen aan DNB-richtlijnen en NEN 7510. De organisatie heeft zowel een interne PKI als gevoelige cloud-databases met medische declaratiegegevens. In plaats van dure on-premises HSM's voor alles aan te schaffen, kiest de architect voor een hybride tiering-ontwerp.

```text output
Sleutelarchitectuur (Zorgverzekeraar):
- Offline Root CA & Code Signing (Tier 0):
  * Oplossing : On-premises HSM (2x appliance, FIPS 140-3 Level 3) in twee datacenters
  * Beheer    : 3-of-5 quorum met fysieke smartcards, opgeslagen in gescheiden kluizen
- Cloud-databases & Data Lake (Tier 1):
  * Oplossing : Cloud Managed HSM met BYOK (sleutel lokaal gegenereerd, veilig geïmporteerd)
  * Beleid    : Jaarlijkse sleutelrotatie, soft-delete (90 dagen) en purge-protection verplicht
- Applicatiesecrets & API-keys (Tier 2):
  * Oplossing : Standaard Cloud Key Vault gekoppeld via Managed Identity (geen hardcoded secrets)
- Kostenbesparing: 55% lagere TCO dan volledig dedicated HSM-landschap, met volledige audit-compliance
```

## Veelvoorkomende fouten

- **Geen herstelprocedure of quorum-back-up inrichten**: als een HSM defect raakt of de enige beheerder met de PIN vertrekt, zijn alle versleutelde databases of de hele PKI onherstelbaar verloren.
- **Purge-protection en soft-delete uitschakelen in een cloud Key Vault**: een kwaadwillende of foutief script kan dan de hoofdsleutel definitief verwijderen, wat neerkomt op directe cryptografische vernietiging van alle data.
- **HSM-latentie en doorvoercapaciteit (TPS) onderschatten**: elke cryptografische operatie via een externe HSM kost netwerklatentie; gebruik daarom altijd envelope encryption (DEK lokaal in geheugen, KEK in de HSM).
- **BYOK verwarren met volledige juridische soevereiniteit**: bij BYOK staat de sleutel tijdens gebruik alsnog in de cloud-HSM van de provider; als de wetgever of toezichthouder volledige uitsluiting van de cloudprovider eist, is HYOK vereist.

## Controle achteraf

- Controleer of voor elke sleutelcategorie (Tier 0, 1 en 2) het vereiste FIPS-niveau, eigenaarschap en de rotatiefrequentie expliciet zijn vastgelegd.
- Verifieer dat functiescheiding actief is tussen het beheren van de HSM-configuratie en het daadwerkelijk aanroepen van cryptografische sleutels.
- Test de fail-over naar de secundaire HSM en oefen periodiek de herstelprocedure van een back-upsleutel in een geïsoleerde testomgeving.
- Controleer of soft-delete, purge-protection en SIEM-logging op alle Key Vaults en HSM-partities zijn ingeschakeld.
---
id: ontwerp-bastion-jump-host-session-recording
title: Beheertoegang via jump hosts en Privileged Session Management (PSM) met sessie-opname ontwerpen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpsjabloon voor veilige beheertoegang tot kritieke infrastructuur via bastion-hosts, Just-in-Time toegang en Privileged Session Management met sessie-opname.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, IAM]
tags: [bastion, jump-host, psm, pam, sessie-opname, jit, beheertoegang, rdp, ssh]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-privileged-access-paw-bastion, ontwerp-wachtwoordkluis-enterprise-secretbeheer, zero-trust-architectuur-ontwerp-principes, ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Directe RDP-, SSH- of webbeheertoegang vanaf reguliere kantoorwerkplekken naar servers en netwerkapparatuur vergroot de kans op laterale beweging en credential theft enorm. Door al het beheerverkeer te kanaliseren via een geharde bastion-omgeving met Privileged Session Management (PSM) en sessie-opname scherm je beheerpoorten af, injecteer je wachtwoorden zonder ze aan de beheerder te tonen en bouw je een sluitende audittrail op.

## Ontwerpprincipes en afwegingen

Een eenvoudige jump host (een geharde Windows- of Linux-server in het management-VLAN) biedt netwerkisolatie, maar voorkomt nog niet dat beheerders wachtwoorden kopiëren of ongemerkt wijzigingen doorvoeren. Een volwaardige PSM-oplossing (onderdeel van PAM) fungeert als protocol-proxy: de beheerder authenticeert met sterke MFA op het PSM-portaal, vraagt eventueel Just-in-Time (JIT) toegang aan met een ticketnummer, waarna de proxy de sessie naar de doelserver opbouwt, de credentials injecteert en het volledige scherm of commando-verloop opneemt.

| Component / Ontwerpkeuze | Eenvoudige Jump Host | Bastion + PAM/PSM-proxy | Beveiligingsimpact |
| --- | --- | --- | --- |
| Netwerktoegang tot doelsystemen | Alleen vanaf jump host toegestaan | Alleen vanaf PSM-proxy toegestaan | Voorkomt directe toegang vanuit kantoor- en VPN-VLAN |
| Wachtwoordzichtbaarheid | Beheerder typt of plakt zelf wachtwoord | Wachtwoord wordt door kluis geïnjecteerd | Voorkomt diefstal of hergebruik van lokale admin-wachtwoorden |
| Sessie-opname & Audit | Alleen standaard OS-eventlogs | Video-opname (RDP) en toetsaanslag/commando-log (SSH) | Bewijslast bij incidenten, audits en leveranciersbeheer |
| Bestandsoverdracht & Klembord | Vaak standaard aan (risico op exfiltratie) | Centraal uitgeschakeld of via gescand portaal | Beperkt malware-introductie en datadiefstal |
| Just-in-Time (JIT) toegang | Permanente groepslidmaatschappen | Tijdgebonden (bijv. 2 uur) na goedkeuring/ticket | Elimineert permanente beheerrechten (zero standing privilege) |

## Aanpak en sjabloon

Plaats de bastion- of PSM-servers in een strikt gescheiden managementzone. Alleen geharde beheerwerkplekken (PAW's) of geautoriseerde leveranciers via een beveiligde gateway mogen verbinding maken met de PSM-interface. Blokkeer op firewallniveau alle RDP (3389), SSH (22), WinRM en hypervisor-beheerpoorten vanuit kantoor-VLAN's direct naar servers. Houd bij sessie-opname rekening met AVG en ondernemingsraad (OR): informeer beheerders en leveranciers vooraf via een inlogbanner, leg een bewaartermijn vast en beperk toegang tot de opnames met een vier-ogenprincipe.

```text safe
Ontwerpsjabloon Bastion / PSM-architectuur
1. Toegangspad (Strikt één ingang):
   Beheerder (PAW + FIDO2 MFA) -> HTTPS (443) naar PSM-portaal -> Doelsysteem (RDP/SSH/HTTPS)
   * Direct verkeer Kantoor-VLAN -> Server-VLAN op poort 22/3389/5985: DENY + LOG

2. Autorisatie en Just-in-Time (JIT):
   - Standaard geen actieve beheerrechten op doelsystemen
   - Aanvraag vereist reden + ITSM-wijzigings- of incidentnummer
   - Productie/Tier 0: goedkeuring door tweede beheerder (vier-ogenprincipe)
   - Maximale sessieduur: 2 uur (automatische beëindiging na inactiviteit: 15 min)

3. Credential-beheer en hardening:
   - PSM haalt wachtwoord/SSH-sleutel uit PAM-kluis en injecteert direct in sessie
   - Automatische wachtwoordrotatie na elke beëindigde sessie (one-time-use)
   - Klembord-synchronisatie, drive-redirection en print-redirection: UIT

4. Sessie-opname en privacy (AVG/OR):
   - Opname van alle RDP-schermacties en SSH-commando's (metadata + indexering)
   - Versleutelde opslag op aparte audit-storage (WORM / immutable)
   - Bewaartermijn: 90 dagen (of conform wettelijke sectornorm)
   - Inzage in opnames alleen door Security Officer + IT-manager (dubbele goedkeuring)
```

## Voorbeeld

Een middelgroot Nederlands ziekenhuis werkt met 18 externe medische en IT-leveranciers die regelmatig onderhoud uitvoeren aan EPD-servers, beeldvormende systemen en koppelingen. Voorheen kregen leveranciers een eigen VPN-account met brede RDP-toegang. Het nieuwe ontwerp vervangt dit door een centrale PSM-bastion met sessie-opname.

```text output
Beheerarchitectuur externe leveranciers (Ziekenhuis):
- Toegang         : Leverancier logt in via browser op PSM-portaal met eigen identiteit + MFA
- Goedkeuring     : Functioneel beheerder keurt toegangsverslag goed voor 1 specifiek systeem (max. 4 uur)
- Sessie-opbouw   : PSM-proxy opent RDP-sessie naar EPD-server met eenmalig geroteerd service-account
- Beperkingen     : Geen klembord, geen lokale schijven; bestandsimport alleen via gescande MFT-zone
- Monitoring      : Live meekijken mogelijk door eigen beheerder + volledige video-opname op WORM-opslag
- Resultaat       : 100% inzicht in leveranciersacties (NEN 7510 compliant), VPN-risico geëlimineerd
```

## Veelvoorkomende fouten

- **Directe RDP- of SSH-toegang naast de jump host open laten staan**: als de firewall direct verkeer vanuit het kantoor- of VPN-netwerk nog toestaat, omzeilen beheerders de bastion uit gemak.
- **Jump hosts gebruiken als algemene werkplek met browser en e-mail**: een jump host waarop internetbrowsen of e-mailen mogelijk is, vormt een direct infectierisico voor het hele serverlandschap.
- **Opnames opslaan op dezelfde server als de bastion zelf**: als een aanvaller de bastion overneemt, kan deze direct de eigen sessie-opnames en logbestanden wissen.
- **Privacy en medezeggenschap (OR) vergeten bij sessie-opname**: het opnemen van schermactiviteiten van medewerkers valt onder de AVG en de Wet op de ondernemingsraden; zonder duidelijk beleid en instemming mag het niet zomaar worden ingezet.

## Controle achteraf

- Test vanaf een reguliere kantoorwerkplek en VPN-verbinding of directe verbindingen naar poort 22, 3389 en hypervisor-beheerinterfaces daadwerkelijk door de firewall worden geblokkeerd en gelogd.
- Controleer of een beheerder na beëindiging van een PSM-sessie het gebruikte accountwachtwoord niet kan inzien en of automatische wachtwoordrotatie direct plaatsvindt.
- Verifieer dat sessie-opnames versleuteld worden weggeschreven naar gescheiden opslag en dat terugkijken zelf ook een auditlog genereert.
- Bevestig dat de inlogbanner met melding van sessie-opname actief is en dat het bewaarbeleid technisch wordt afgedwongen.
---
id: ontwerp-honey-tokens-deception-detectie
title: Deception-technieken en honeytokens opnemen in een beveiligingsontwerp voor vroege detectie
category: ontwerp
subcategory: Securityarchitectuur
description: Praktisch ontwerpkader om honeytokens, canary-bestanden en decoy-accounts in te zetten voor betrouwbare vroege detectie van aanvallers met minimale false positives.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Detectie]
tags: [deception, honeytokens, honeypot, canary, detectie, siem, soc, active-directory]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen, zero-trust-architectuur-ontwerp-principes, ontwerp-bastion-jump-host-session-recording, ontwerp-wachtwoordkluis-enterprise-secretbeheer]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Preventieve maatregelen kunnen nooit honderd procent van alle aanvallen tegenhouden. Zodra een aanvaller binnen een netwerk is, voert deze verkenning (reconnaissance), credential harvesting en laterale beweging uit. Traditionele detectieregels genereren vaak veel ruis (false positives). Deception-technieken zoals honeytokens en lokaccounts draaien dit om: omdat geen enkele legitieme gebruiker of applicatie ze ooit mag aanraken, levert vrijwel elke interactie een direct en uiterst betrouwbaar alarmsignaal op.

## Ontwerpprincipes en afwegingen

Een effectief deception-ontwerp plaatst lichte, geloofwaardige lokmiddelen (breadcrumbs) op plekken waar een aanvaller logischerwijs zoekt, zonder zelf een nieuw aanvalsoppervlak te introduceren. Anders dan complexe, hoog-interactieve honeypots (die beheerintensief en risicovol zijn bij uitbraak), bieden honeytokens en laag-interactieve decoys een hoge detectiewaarde met minimale operationele last.

| Deception-type | Plaatsing in architectuur | Wat het detecteert | Risico / Aandachtspunt |
| --- | --- | --- | --- |
| Active Directory lokaccount (Honey User) | AD met aantrekkelijke naam (bijv. `svc-backup-sql`) + SPN | Kerberoasting, brute-force, wachtwoord-spraying | Account moet uitgeschakeld zijn of inloggen blokkeren zonder echte rechten |
| Canary-bestanden / documenten | Netwerkshares, SharePoint, servermappen (`Wachtwoorden_2026.xlsx`) | Ransomware-versleuteling, onbevoegde data-verkenning | Alleen effectief als bestandsopeningen of DNS-callbacks direct naar SIEM gaan |
| Honeytoken API-key / Cloud-secret | Code-repositories, `.env`-bestanden, wachtwoordkluis-lokmap | Diefstal van secrets uit CI/CD, Git of werkstations | Sleutel mag uitsluitend rechtenloos zijn en alleen CloudTrail/auditlogs triggeren |
| Laag-interactieve netwerk-decoy | Server-VLAN of OT-segment (emuleert SSH/RDP/SMB-poort) | Interne poortscans en geautomatiseerde laterale beweging | Strikt isoleren in netwerk; mag nooit uitgaand verkeer naar productie initiëren |

## Aanpak en sjabloon

Plaats deception-elementen op basis van het aanvalspad (MITRE ATT&CK): verkenning, toegang tot credentials en verplaatsing naar kritieke servers. Zorg dat elk lokmiddel een eigen, unieke identificatie heeft en direct gekoppeld is aan een hoog-prioriteit-playbook in het SIEM of SOC. Documenteer de honeytokens in een afgeschermde lijst voor het securityteam, zodat ook geautoriseerde vulnerability scanners worden uitgezonderd of herkend.

```text safe
Ontwerpsjabloon Deception & Honeytokens
1. Selectie van lokmiddelen (minimaal 3 lagen):
   - Identity-laag : 2x AD-lokaccount met SPN (geen rechten, inloggen geweigerd via GPO)
   - Data-laag     : Canary-documenten op afdelingsshares + 1x op beheershare
   - Cloud/DevOps  : 1x rechtenloze IAM-access-key in afgeschermde test-repo en op bastion-profiel

2. Detectie- en alarmeringskoppeling:
   - AD-lokaccount : SIEM-alert (Priority: HIGH) op Event ID 4768, 4769 (TGS), 4624, 4625
   - Canary-bestand: Alert op bestandstoegang (Event ID 4663) of externe DNS-canary-lookup
   - Cloud-token   : Alert op elke API-aanroep in CloudTrail / Azure Activity Log

3. Isolatie en veiligheid:
   - Lokaccounts zijn nooit lid van beheergroepen en hebben geen mail- of applicatietoegang
   - Netwerk-decoys draaien op apart beheer-VLAN zonder uitgaande firewallregels naar productie
   - Uitzondering (allowlist) uitsluitend voor geplande IP's van interne vulnerability-scanner

4. Respons-playbook (SOC / Beheerteam):
   - Stap 1 (binnen 15 min): Verifieer bron-IP, werkstation en betrokken gebruikersaccount
   - Stap 2                : Isoleer bron-endpoint via EDR bij bevestigde ongeautoriseerde actie
   - Stap 3                : Start incidentrespons voor controle op verdere laterale beweging
```

## Voorbeeld

Een Nederlandse middelgrote logistieke dienstverlener (450 medewerkers) heeft een klein IT-team en werkt met een externe Managed SOC-dienst. Om ransomware en stille indringers vroeg te detecteren zonder het SOC te overspoelen met meldingen, worden vier gerichte honeytokens in het ontwerp opgenomen.

```text output
Deception-ontwerp (Logistieke dienstverlener, 450 medewerkers):
- Token 1 (AD Kerberoasting):
  * Account : svc_erp_archive met geconfigureerde SPN, lid van geen enkele groep
  * Trigger : Event ID 4769 (Kerberos TGS-aanvraag) -> P1-ticket bij Managed SOC
- Token 2 (Ransomware-detectie op fileserver):
  * Bestand : \\fileserver\Algemeen\00_Financiele_Overzichten_2026.docx (alfabetisch bovenaan)
  * Trigger : Wijziging of hernoeming -> directe EDR-alert en automatische SMB-sessie-blokkade
- Token 3 (Cloud-secret op IT-werkstations):
  * Token   : Rechtenloze AWS/Azure-service-principal-key in dummy-configuratiebestand
  * Trigger : Elke authenticatiepoging bij cloudprovider -> P1-alert naar SOC
- Evaluatie na 6 maanden:
  * 0 false positives (na uitsluiten van 1 interne back-up-indexer op Token 2)
  * Tijdens een jaarlijkse pentest werd de pentester binnen 11 minuten gedetecteerd op Token 1
```

## Veelvoorkomende fouten

- **Lokaccounts per ongeluk echte rechten of zwakke wachtwoorden geven**: een honeytoken mag nooit als echt opstapje dienen; als een aanvaller er daadwerkelijk mee kan inloggen op een server, verergert het de aanval.
- **Geen koppeling maken met een actief responsproces**: een honeytoken dat alleen in een logbestand schrijft zonder directe hoog-prioriteit-alarmering mist zijn doel volledig.
- **Back-upsoftware, antivirus of zoekindexers vergeten uit te sluiten**: als een nachtelijke virusscanner of back-upagent het canary-bestand leest, ontstaan herhaalde false positives waardoor beheerders het alarm gaan negeren.
- **Te voor de hand liggende namen kiezen**: een account met de naam `honeypot-admin` of een bestand `trap.docx` wordt door een ervaren aanvaller direct herkend en ontweken.

## Controle achteraf

- Voer na implementatie een gecontroleerde test uit op elk honeytoken (bijvoorbeeld een eenmalige TGS-aanvraag of leesactie) en meet de tijd tot het P1-alarm bij het SOC of beheerteam verschijnt.
- Controleer of alle lokaccounts strikt zonder rechten zijn geconfigureerd en uitgesloten zijn van reguliere gebruikersgroepen.
- Verifieer of de lijst met geplaatste honeytokens veilig en vertrouwelijk is gedocumenteerd (alleen toegankelijk voor het securityteam).
- Bevestig dat het SOC beschikt over een concreet draaiboek om binnen 15 minuten op een deception-melding te reageren.
---
id: ontwerp-dns-beveiliging-rpz-protective-dns
title: Protective DNS, Response Policy Zones (RPZ) en DNS-filtering in het netwerkontwerp opnemen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerprichtlijnen voor Protective DNS met Response Policy Zones (RPZ), versleutelde DNS-overdracht en egress-blokkade om malwarecommunicatie en phishing te stoppen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Netwerkontwerp]
tags: [dns, protective-dns, rpz, dns-filtering, doh, dot, dnssec, egress-filtering]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen, zero-trust-architectuur-ontwerp-principes, ontwerp-email-authenticatie-architectuur-bimi]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vrijwel elke fase van een cyberaanval — van phishinglinks tot Command-and-Control (C2) van ransomware en DNS-tunneling — maakt gebruik van DNS. Protective DNS (PDNS) gebruikt DNS als actieve beveiligingslaag: kwaadaardige domeinen worden al bij de naamresolutie geblokkeerd of omgeleid naar een sinkhole voordat een verbinding kan worden opgebouwd. Een goed netwerkontwerp dwingt af dat alle apparaten deze beveiligde DNS-laag daadwerkelijk gebruiken.

## Ontwerpprincipes en afwegingen

Protective DNS werkt alleen effectief als endpoints de centrale resolvers niet kunnen omzeilen. Browsers en malware gebruiken steeds vaker DNS-over-HTTPS (DoH) naar publieke resolvers zoals `1.1.1.1` of `8.8.8.8`, waardoor interne DNS-filtering en -logging blind worden. Daarom combineert een volwassen ontwerp centrale recursieve resolvers met Response Policy Zones (RPZ) of een cloud-PDNS-dienst, strikte egress-filtering op de firewall en een oplossing voor thuiswerkers.

| Component / Keuze | Werking | Voordelen | Aandachtspunten |
| --- | --- | --- | --- |
| Lokale Resolver met RPZ | Interne DNS-servers (BIND, Unbound, PowerDNS) laden threat-feeds via RPZ | Volledige controle, lage latentie, interne client-IP's direct zichtbaar in logs | Vereist beheer van threat-feeds en redundantie op meerdere locaties |
| Cloud Protective DNS | Uitgaande DNS doorgestuurd naar gespecialiseerde PDNS-dienst (met agent voor laptops) | Actuele threat intelligence, schaalbaar, werkt ook voor thuiswerkers | Privacy/AVG-afspraken over DNS-querylogs; afhankelijkheid van externe dienst |
| DNS Sinkholing | Kwaadaardige domeinen krijgen een intern sinkhole-IP terug in plaats van `NXDOMAIN` | Maakt besmette interne endpoints direct zichtbaar voor SOC/beheer | Sinkhole-server mag zelf geen kwetsbare diensten aanbieden |
| Egress DNS-blokkade + DoH-beleid | Firewall blokkeert poort 53/853 rechtstreeks naar internet + browser-GPO schakelt externe DoH uit | Voorkomt omzeiling van interne DNS-filtering door gebruikers en malware | Vereist uitzondering voor uitsluitend de geautoriseerde interne resolvers |

## Aanpak en sjabloon

Richt een tweelaags DNS-architectuur in: interne clients vragen uitsluitend interne DNS-resolvers (of de lokale PDNS-agent) aan. De interne resolvers sturen externe queries versleuteld (DoT/DoH) door naar de Protective DNS-dienst of passen zelf actuele RPZ-lijsten (malware, phishing, C2, newly registered domains) toe. Schakel DNSSEC-validatie in op de recursieve resolvers en stuur alle DNS-logs en geblokkeerde queries naar het SIEM voor detectie van DNS-tunneling en DGA-domeinen (Domain Generation Algorithms).

```text safe
Netwerkontwerp Protective DNS (Kantoor + Thuiswerkplekken)
1. Interne DNS-stroom (Kantoor, Servers, IoT):
   - Alle clients -> Interne DNS-resolvers (minimaal 2x redundant)
   - Firewall-regel uitgaand:
     * ALLOW : Interne DNS-resolvers -> PDNS-upstream (TCP/853 DoT of TCP/443 DoH)
     * DENY  : Alle overige bronnen -> Internet op UDP/53, TCP/53 en TCP/853 (+ LOG)
   - Browserbeleid (Intune/GPO): Externe DoH uitschakelen (gebruik OS-resolver)

2. Filtering- en RPZ-beleid:
   - Blokkeer (NXDOMAIN of Sinkhole): Malware, C2, Phishing, Cryptomining, Botnets
   - Alert / Blokkeer optioneel     : Newly Registered Domains (< 7 dagen oud)
   - DNSSEC-validatie               : AAN op recursieve resolvers

3. Thuiswerkers en mobiele apparaten:
   - Beheerde laptops : PDNS-agent (of always-on VPN) dwingt dezelfde filtering af buiten kantoor
   - Gastnetwerk      : Direct naar PDNS-upstream (zonder toegang tot interne DNS-zones)

4. Logging en detectie:
   - Log: tijdstip, intern client-IP, opgevraagd domein, querytype (TXT/A/AAAA), actie
   - SIEM-detectieregels: hoog aantal NXDOMAIN-antwoorden, extreem lange subdomeinen (DNS-tunneling)
```

## Voorbeeld

Een Nederlandse gemeente met 900 medewerkers en 12 buitenlocaties wil voldoen aan de NCSC-richtlijnen voor Protective DNS en voorkomen dat besmette laptops of IoT-camera's contact leggen met C2-servers. De gemeente combineert interne DNS-resolvers met een Europese Protective DNS-dienst en strikte firewallregels.

```text output
Protective DNS-architectuur (Gemeente, 900 werkplekken):
- Interne resolvers   : 2x redundante DNS-resolvers met DNSSEC-validatie en lokale RPZ-override
- Upstream PDNS       : Versleutelde DoT-verbinding (TCP/853) naar geautoriseerde PDNS-provider
- Egress-handhaving   : Firewall blokkeert direct poort 53/853 voor alle gebruikers-, server- en IoT-VLAN's
- Browser-hardening   : Intune-profiel schakelt eigen DoH-resolvers in Edge, Chrome en Firefox uit
- Thuiswerkplekken    : Beveiligde DNS-agent actief op alle laptops (dezelfde blokkeerlijsten als op kantoor)
- SIEM-koppeling      : Geblokkeerde queries en pogingen om poort 53 te omzeilen triggeren een SOC-alert
- Resultaat           : Gemiddeld 45 geblokkeerde phishing- en tracker-domeinen per week zonder merkbare vertraging
```

## Veelvoorkomende fouten

- **Alleen interne DNS-servers aanpassen zonder uitgaand poort 53 te blokkeren**: malware met hardcoded DNS-servers (zoals `8.8.8.8`) omzeilt de hele Protective DNS-oplossing moeiteloos.
- **DNS-over-HTTPS (DoH) in webbrowsers vergeten**: moderne browsers schakelen soms automatisch over naar externe DoH-providers, waardoor DNS-filtering en -logging op kantoor worden gepasseerd.
- **Alleen de firewall of NAT-gateway als client-IP loggen**: als DNS-queries via een forwarder lopen zonder behoud van het oorspronkelijke client-IP, weet het SOC wel dát er een C2-domein is opgevraagd, maar niet vanaf welke besmette werkplek.
- **Geen snelle uitzonderingsprocedure (allowlist) inrichten**: bij een false positive op een legitiem zakelijk domein moeten beheerders het domein gecontroleerd kunnen vrijgeven zonder de hele filtering uit te schakelen.

## Controle achteraf

- Test vanaf een werkstation in het kantoor-VLAN en IoT-VLAN of een directe query naar een externe DNS-server (`nslookup voorbeeld.nl 1.1.1.1`) wordt geblokkeerd en gelogd door de firewall.
- Verifieer met een officieel testdomein van de PDNS-provider of kwaadaardige categorieën daadwerkelijk worden geblokkeerd of naar de sinkhole worden geleid.
- Controleer in het SIEM of bij een geblokkeerde DNS-query het exacte interne client-IP en de hostnaam zichtbaar zijn.
- Test op een thuiswerk-laptop buiten het bedrijfsnetwerk of de PDNS-filtering nog steeds actief is.
---
id: ontwerp-api-beveiliging-rate-limiting-mtls
title: API-beveiligingsarchitectuur ontwerpen: OAuth 2.0 scopes, mTLS, rate limiting en schema-validatie
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpsjabloon voor het beveiligen van publieke en keten-API's met OAuth 2.0 scopes, mutual TLS (mTLS), rate limiting en strikte schema-validatie.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, API]
tags: [api-beveiliging, oauth2, mtls, rate-limiting, openapi, owasp-api, jwt, autorisatie]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-api-gateway-integratiearchitectuur, ontwerp-databescherming-encryptie-at-rest-in-transit, zero-trust-architectuur-ontwerp-principes, ontwerp-pki-certificaat-automatisering-acme]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

API's vormen de ruggengraat van moderne webapplicaties, mobiele apps en ketenkoppelingen tussen organisaties. Omdat API's directe programmatische toegang geven tot bedrijfslogica en data, leiden zwakke autorisatie, ontbrekende snelheidslimieten of onvoldoende invoervalidatie snel tot grootschalige datalekken (zoals OWASP API1: Broken Object Level Authorization). Een gelaagde API-beveiligingsarchitectuur borgt zowel de rand (API Gateway) als de onderliggende applicatielogica.

## Ontwerpprincipes en afwegingen

API-beveiliging berust op vier pijlers: sterke authenticatie (wie belt er?), fijnmazige autorisatie (wat mag deze beller met dit specifieke object?), misbruikbescherming (hoe vaak en hoe groot?) en strikte contracthandhaving (voldoet het verzoek exact aan het OpenAPI-schema?). Een API Gateway handelt generieke beveiliging af (TLS/mTLS, tokenvalidatie, rate limiting, schema-check), terwijl objectniveau-autorisatie (BOLA) altijd in de backend-service zelf moet worden gecontroleerd.

| Beveiligingslaag | Mechanisme | Waar afdwingen | Beschermt tegen |
| --- | --- | --- | --- |
| Authenticatie (Client/User) | OAuth 2.0 / OIDC (JWT) + mTLS voor B2B-koppelingen | API Gateway + Identity Provider | Ongeautoriseerde toegang, gestolen bearer tokens |
| Fijnmazige autorisatie | Minimale OAuth-scopes + BOLA-check op object-ID | Gateway (scopes) + Backend (objectrechten) | Inzage in gegevens van andere klanten/patiënten |
| Misbruikbescherming | Rate limiting (per client/IP), burst-limiet en payload-limiet | API Gateway / WAF | DoS, credential stuffing, geautomatiseerd data-scrapen |
| Contract- & Invoervalidatie | Strikte OpenAPI/JSON Schema-validatie (allowlist) | API Gateway + Backend | Injectie-aanvallen, mass assignment, onverwachte velden |

## Aanpak en sjabloon

Definieer elke API contract-first via een OpenAPI-specificatie en laat de API Gateway elk inkomend verzoek tegen dit contract valideren (inclusief maximale payloadgrootte en toegestane HTTP-methoden). Gebruik voor machine-to-machine-koppelingen tussen organisaties altijd mutual TLS (mTLS) gecombineerd met kortlopende OAuth 2.0-tokens (maximaal 5 tot 15 minuten geldig), bij voorkeur gebonden aan het clientcertificaat (RFC 8705, certificate-bound access tokens).

```yaml
# Ontwerpsjabloon API-beveiligingsbeleid (API Gateway + Backend)
api_security_policy:
  transport:
    min_tls_version: "1.3"
    mtls_verplicht_voor: ["b2b-keten-apis", "interne-admin-apis"]
    certificaat_revocation_check: true
  authenticatie_en_autorisatie:
    standaard: "OAuth 2.0 / OIDC (JWT met RS256 of ES256)"
    jwt_validatie: ["signature", "iss", "aud", "exp", "nbf"]
    max_token_looptijd_minuten: 15
    scopes_principe: "least-privilege (bijv. orders:read, orders:write)"
    object_autorisatie: "Backend verifieert dat opgevraagd object bij subject/tenant hoort (anti-BOLA)"
  rate_limiting_en_quotas:
    publieke_endpoints: "60 requests/minuut per client_id (burst 10)"
    gevoelige_endpoints_login_export: "10 requests/minuut per client_id + IP"
    max_payload_grootte_kb: 256
    response_bij_overschrijding: "HTTP 429 Too Many Requests + Retry-After header"
  schema_validatie:
    mode: "strict (onbekende velden en ongeldige types direct weigeren met HTTP 400)"
    response_filtering: "Verwijder interne stacktraces en overbodige velden (anti-BOPLA)"
```

## Voorbeeld

Een Nederlandse financiële dienstverlener (MKB-kredietverstrekker) ontsluit een keten-API voor 25 externe intermediairs om kredietaanvragen in te dienen en de status op te vragen. Om datalekken tussen intermediairs en scraping te voorkomen, wordt een strikte API-beveiligingsarchitectuur ontworpen.

```text output
API-beveiligingsarchitectuur (Kredietverstrekker, 25 B2B-intermediairs):
- Edge & Transport  : API Gateway vereist TLS 1.3 met mTLS (eigen PKI-clientcertificaat per intermediair)
- Authenticatie     : OAuth 2.0 Client Credentials flow -> JWT geldig voor 10 minuten, gebonden aan mTLS-certificaat
- Scopes & BOLA     :
  * Scope 'aanvraag:create' en 'aanvraag:read' per endpoint afgedwongen op Gateway
  * Backend controleert bij GET /aanvragen/{id} of 'intermediair_id' uit JWT overeenkomt met dossier
- Rate Limiting     : 120 verzoeken/minuut per intermediair; max. payload 512 KB; HTTP 429 bij overschrijding
- Schema-validatie  : OpenAPI 3.1 strict-validatie blokkeert extra JSON-velden (voorkomt aanpassing rentetarief)
- Logging           : Correlatie-ID, client_id, endpoint en HTTP-status naar SIEM (zonder BSN/tokens in logs)
```

## Veelvoorkomende fouten

- **Autorisatie alleen op de API Gateway regelen en BOLA vergeten**: een geldig JWT met scope `orders:read` voorkomt niet dat gebruiker A via `/orders/1002` de bestelling van gebruiker B opvraagt als de backend het eigenaarschap niet controleert.
- **Alleen op IP-adres rate-limiten**: achter een gezamenlijke kantoor-NAT of mobiel netwerk blokkeer je dan legitieme gebruikers, terwijl een aanvaller met meerdere IP's de limiet omzeilt; limiteer primair op `client_id` of gebruikersidentiteit.
- **Volledige database-objecten terugsturen in API-responses**: zonder expliciete response-DTO's lekken vaak interne velden zoals interne notities, kostprijzen of rolvlaggen naar de client.
- **Tokens of persoonsgegevens (BSN, wachtwoorden) mee-loggen in API-accesslogs**: debug-logging van volledige HTTP-headers (`Authorization`) of request-bodies creëert een nieuw datalek in het logplatform.

## Controle achteraf

- Test expliciet op Broken Object Level Authorization (BOLA) door met een geldig token van client A een resource-ID van client B op te vragen; de API moet `403 Forbidden` of `404 Not Found` retourneren.
- Verifieer dat verzoeken zonder geldig mTLS-certificaat, met een verlopen JWT of met niet-gedefinieerde JSON-velden al op de API Gateway worden geweigerd.
- Voer een belastingstest uit boven de ingestelde rate-limit en controleer of `HTTP 429` correct wordt teruggegeven zonder dat de backend overbelast raakt.
- Controleer de API-logs in het SIEM op afwezigheid van `Authorization`-headers, API-sleutels en gevoelige persoonsgegevens.
---
id: ontwerp-container-security-supply-chain-runtime
title: Containerbeveiliging ontwerpen over de hele keten: base images, signing, admission control en runtime
category: ontwerp
subcategory: Securityarchitectuur
description: Ketenontwerp voor veilige containerplatformen van geharde base images en image-signing tot admission control en runtime-isolatie.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Containers]
tags: [containers, kubernetes, supply-chain, sbom, signing, admission-control, runtime-security, devsecops]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen, zero-trust-architectuur-ontwerp-principes, ontwerp-pki-certificaat-automatisering-acme, ontwerp-wachtwoordkluis-enterprise-secretbeheer]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Containers delen de kernel van de onderliggende host en worden razendsnel gebouwd en uitgerold via CI/CD-pipelines. Zonder beveiliging over de volledige keten kunnen kwetsbare base images, gemanipuleerde packages of te ruim geconfigureerde containers (zoals `privileged: true`) leiden tot een volledige overname van het containerplatform. Een ketenontwerp borgt beveiliging in elke fase: bouwen, opslaan, toelaten en draaien.

## Ontwerpprincipes en afwegingen

Containerbeveiliging werkt volgens het principe van defense-in-depth over vier fasen. In de bouwfase beperk je het aanvalsoppervlak met minimale (distroless) base images, genereer je een Software Bill of Materials (SBOM) en onderteken je het image cryptografisch. In de distributiefase mogen clusters uitsluitend uit een eigen, gescande private registry pullen. Bij uitrol blokkeert een Admission Controller alles wat niet aan het beleid voldoet, waarna runtime-hardening en gedragsdetectie de laatste verdedigingslinie vormen.

| Ketenfase | Kernmaatregelen | Typische technologie / standaard | Doel |
| --- | --- | --- | --- |
| Build & Supply Chain | Minimale base images (distroless/chainguard), CVE-scan, SBOM, image-signing | Trivy/Grype, CycloneDX/SPDX, Cosign (Sigstore) | Voorkomen dat kwetsbare of onbekende software wordt gebouwd |
| Registry & Distributie | Private registry, immutable tags (verwijzen op SHA256-digest), periodieke herscan | Harbor, ACR, ECR, Artifact Registry | Voorkomen van image-vervanging en afhankelijkheid van publieke hubs |
| Admission Control | Afdwingen van handtekening, non-root, geen `privileged`, resource-limieten | OPA Gatekeeper, Kyverno, Pod Security Standards | Technisch voorkomen dat onveilige configuraties het cluster binnenkomen |
| Runtime & Netwerk | Read-only root filesystem, drop capabilities, NetworkPolicies, eBPF-detectie | Seccomp, AppArmor, Cilium/Calico, Falco | Beperken van schade en direct detecteren van afwijkend container-gedrag |

## Aanpak en sjabloon

Leg het beleid voor containerbeveiliging vast als code (Policy-as-Code) zodat zowel ontwikkelaars in CI/CD als het cluster zelf exact dezelfde regels hanteren. Verbied expliciet het gebruik van `:latest`-tags in productie, eis dat containers draaien als een niet-root-gebruiker met een read-only bestandssysteem en schakel standaard-deny NetworkPolicies in tussen namespaces.

```yaml
# Ontwerpsjabloon: Minimale beveiligingseisen voor productie-containers
container_security_baseline:
  supply_chain:
    toegestane_registries: ["registry.intern.voorbeeld.nl/*"]
    verwijzing: "Verplicht op immutable SHA256-digest (geen :latest)"
    signing: "Verplichte Cosign-handtekening door CI/CD-pipeline"
    sbom: "SPDX of CycloneDX bijgevoegd als OCI-artifact"
    cve_gate: "Blokkeer build bij CRITICAL of HIGH CVE met beschikbare fix"
  admission_control_beleid:
    pod_security_standard: "restricted"
    run_as_non_root: true
    allow_privilege_escalation: false
    read_only_root_filesystem: true
    capabilities_drop: ["ALL"]
    seccomp_profile: "RuntimeDefault"
    resource_limits_verplicht: true
  runtime_en_netwerk:
    network_policy: "Default-deny ingress en egress per namespace"
    secrets: "Via externe Secret Manager / CSI-driver (nooit in image of Git)"
    runtime_detectie: "eBPF-monitoring op shell-spawn, onverwachte uitgaande verbindingen en binaire wijzigingen"
```

## Voorbeeld

Een Nederlands software- en dataplatform voor de agrarische sector (MKB, 120 medewerkers) draait 65 microservices op een beheerd Kubernetes-cluster. Na een audit blijkt dat ontwikkelaars direct images van Docker Hub trekken en meerdere pods als `root` draaien. De architect ontwerpt een gesloten containerketen.

```text output
Containerbeveiligingsketen (Dataplatform, 65 microservices):
- Build-pipeline  :
  1. Goedgekeurde distroless base image uit eigen private registry
  2. Automatische CVE-scan + SBOM-generatie + Cosign-ondertekening met kortlopend OIDC-certificaat
- Admission Gate  : Kyverno-beleid op Kubernetes-cluster:
  * Weigert elk image zonder geldige Cosign-handtekening of buiten eigen registry
  * Weigert pods met runAsUser: 0, privileged: true of ontbrekende CPU/RAM-limieten
- Runtime-isolatie:
  * Default-deny NetworkPolicies tussen alle klant- en backend-namespaces
  * eBPF runtime-agent stuurt P1-alert naar SIEM zodra een shell (/bin/sh) in een productie-pod start
- Resultaat       : 82% minder CVE's in productie-images, 100% traceerbaarheid via SBOM per release
```

## Veelvoorkomende fouten

- **Alleen scannen tijdens de build en nooit daarna**: een image dat vandaag veilig is, kan morgen een kritieke zero-day bevatten; images in de registry en draaiende clusters moeten continu opnieuw worden gescand.
- **Secrets inbinden in het container-image of omgevingsvariabelen in Git**: iedereen met leesrechten op het image of de repository kan de secrets direct uitlezen; gebruik een externe Secret Store.
- **Kubernetes NetworkPolicies weglaten**: standaard mag elke pod in een cluster netwerkverkeer sturen naar elke andere pod, waardoor één kwetsbare webcontainer direct bij interne databases kan.
- **Admission control alleen in audit-modus laten staan**: zonder na een gewenningsperiode over te schakelen op `enforce` blijven onveilige configuraties alsnog de productieomgeving bereiken.

## Controle achteraf

- Test de Admission Controller door bewust een ongeautoriseerd image (van publieke Docker Hub of zonder handtekening) en een pod met `privileged: true` aan te bieden; beide moeten worden geweigerd.
- Controleer of een productie-pod met een read-only root filesystem draait en dat schrijven naar systeemmappen (zoals `/usr` of `/etc`) wordt geblokkeerd.
- Verifieer met een netwerktest tussen twee gescheiden namespaces of de default-deny NetworkPolicy onbedoeld verkeer blokkeert.
- Controleer of een test-alert uit de runtime-beveiliging (bijvoorbeeld een `kubectl exec` met shell-start in een test-pod) daadwerkelijk in het SIEM binnenkomt.
---
id: ontwerp-fysieke-beveiliging-toegangscontrole-server
title: Fysieke toegangsbeveiliging voor patchkasten en serverruimtes ontwerpen (zones, sleutelbeheer, CCTV)
category: ontwerp
subcategory: Infrastructuurontwerp
description: Praktisch ontwerpsjabloon voor fysieke toegangsbeveiliging van serverruimtes en patchkasten met beveiligingszones, elektronische toegangscontrole, sleutelbeheer en cameratoezicht.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Infrastructuur]
tags: [fysieke-beveiliging, toegangscontrole, serverruimte, patchkast, zones, sleutelbeheer, cctv, omgevingsbewaking]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-toegangsbeheer-fysiek-digitaal-koppeling, datacenter-serverruimte-fysieke-eisen-ontwerp, ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Digitale beveiliging verliest een groot deel van haar waarde als een onbevoegde fysiek toegang krijgt tot een serverrack, patchkast of netwerkswitch. Met enkele minuten ongestoorde fysieke toegang kan een aanvaller een netwerktap plaatsen, schijven meenemen of via een consolepoort configuraties aanpassen. Een gestructureerd ontwerp voor fysieke toegangsbeveiliging beschermt serverruimtes en verspreide patchkasten met gelaagde zones, registreerbare toegang en detectie.

## Ontwerpprincipes en afwegingen

Fysieke beveiliging volgt net als digitale beveiliging een schillenmodel (concentric circles): van terrein en gebouwschil naar kantoorzone, technische ruimte en uiteindelijk het afgesloten 19-inch rack. Hoe hoger de zoneklasse, hoe strenger de authenticatie, registratie en bouwkundige eisen. Houd altijd rekening met de balans tussen inbraakwering en brandveiligheid (vluchtwegen moeten van binnenuit altijd zonder pas of sleutel te openen zijn).

| Beveiligingszone | Voorbeeldruimtes | Toegangscontrole | Aanvullende maatregelen |
| --- | --- | --- | --- |
| Zone 1 (Publiek / Ontvangst) | Receptie, wachtruimte, bezoekersingang | Vrije inloop tijdens openingstijden, receptieregistratie | Bezoekerspas + verplichte begeleiding naar Zone 2 |
| Zone 2 (Kantoor / Medewerkers) | Werkvloeren, vergaderruimtes | Elektronische toegangspas (MIFARE DESFire EV2/EV3) | Anti-tailgating beleid, sluitronde buiten kantoortijden |
| Zone 3 (Technisch / Patchkasten) | Verdiepings-patchkasten, technische schachten | Elektronisch slot of geregistreerde sleutelkluis (beperkte groep) | Deurcontact (open-deur-alarm), nette afgesloten wandkasten |
| Zone 4 (Hoog risico / Serverruimte) | Centrale serverruimte, MER, UPS- en noodstroomruimte | Twee-factor toegang (pas + PIN of biometrie) + logboek | CCTV op in- en uitgang, inbraakdetectie, brand- en waterdetectie |

## Aanpak en sjabloon

Ontwerp fysieke toegang rondom het principe van minimale rechten (need-to-enter): schoonmaak-, facilitaire en algemene IT-medewerkers hebben geen standaard toegang tot Zone 4. Koppel het toegangscontrolesysteem (bij voorkeur via HR/IAM-processen) zodat bij uitdiensttreding zowel het digitale account als de fysieke pas direct wordt ingetrokken. Zorg dat mechanische noodsleutels niet rondslingeren, maar verzegeld of in een elektronische sleutelkluis met pasregistratie liggen.

```text safe
Ontwerpsjabloon fysieke beveiliging Serverruimte (Zone 4) & Patchkasten (Zone 3)
1. Bouwkundige schil (Serverruimte):
   - Geen ramen naar buiten of op maaiveldniveau; massieve muren tot aan het bouwkundig plafond
   - Brandwerende deur (min. 60 min) met zelfsluitende deurdranger en kieren-afdekking
   - Vluchtwegconformiteit: panieksluiting aan binnenzijde (fail-safe bij brandmelding, fail-secure op buitenzijde)

2. Toegangscontrole en sleutelbeheer:
   - Serverruimte  : Pas (versleutelde RFID, geen kopieerbare 125 kHz) + PIN-code
   - Patchkasten   : Elektronische cilinder of fysieke sleutel uit elektronische sleutelkluis
   - Bezoekers/Monteurs: Alleen onder begeleiding + verplichte registratie (naam, bedrijf, reden, in/uit-tijd)
   - Noodsleutel   : Verzegeld in kluis bij receptie/BHV; zegelbreuk triggert verplichte melding

3. Detectie, CCTV en omgevingsbewaking:
   - Deurcontacten : Alarm naar meldkamer/beheer als deur langer dan 60 seconden openstaat
   - CCTV          : Camera gericht op de buitenzijde en binnenzijde van de serverruimtedeur (retentie max. 28 dagen, AVG)
   - Sensoren      : Temperatuur, luchtvochtigheid, waterlekkage en rookdetectie (SNMP/melding naar beheer)

4. Periodieke review:
   - Kwartaalcontrole van de toegangsrechtenlijst op Zone 3 en Zone 4
   - Controle van toeganglogs versus geregistreerde onderhoudstickets
```

## Voorbeeld

Een middelgrote Nederlandse onderwijsinstelling (MBO-college met 3 gebouwen) heeft één centrale serverruimte (MER) en 14 verdiepingspatchkasten (SER). Uit een interne audit bleek dat de patchkasten met dezelfde eenvoudige baardsleutel te openen waren en dat oud-medewerkers nog actieve passen voor de serverruimte hadden.

```text output
Herontwerp fysieke toegangsbeveiliging (MBO-college, 3 gebouwen):
- Centrale serverruimte (Zone 4):
  * Toegang  : MIFARE DESFire-pas + persoonlijke PIN (alleen 5 systeembeheerders geautoriseerd)
  * Schil    : Verlaagd plafond doorgetrokken met brandwerende scheidingswand tot dakconstructie
  * Detectie : Deurcontact met 45-seconden-timer + CCTV bij ingang (28 dagen bewaartermijn, bordje aanwezig)
  * Rack     : 19-inch racks voorzien van eigen sloten; consolepoorten uitgeschakeld waar niet nodig
- 14 Patchkasten (Zone 3):
  * Toegang  : Vervangen door elektronische sleutelcilinders gekoppeld aan centrale pasregistratie
  * Beheer   : Geen vaste pas voor schoonmaak/conciërges; incidentele toegang via tijdgebonden pas bij receptie
- Proces     : Maandelijkse automatische koppeling met HR-systeem trekt passen bij uitdiensttreding direct in
- Resultaat  : Volledige herleidbaarheid van fysieke toegang, tailgating- en sleutelrisico sterk verlaagd
```

## Veelvoorkomende fouten

- **Verlaagde plafonds of verhoogde vloeren niet doortrekken**: een zware beveiligde deur heeft weinig nut als iemand vanuit het aangrenzende kantoor via het systeemplafond de serverruimte in kan klimmen.
- **Verouderde, eenvoudig kopieerbare toegangspassen gebruiken**: onversleutelde 125 kHz-passen (zoals oudere EM/HID-tags) zijn binnen seconden te klonen met goedkope hardware; gebruik altijd cryptografisch beveiligde passen (zoals DESFire EV2/EV3).
- **Eén universele sleutel voor alle patchkasten zonder registratie**: zodra één sleutel zoekraakt of wordt gekopieerd, zijn alle netwerkkasten in het hele gebouw kwetsbaar.
- **AVG-regels bij cameratoezicht (CCTV) negeren**: zonder duidelijke kenbaarheid (bordjes), doelbinding en een beperkte bewaartermijn (in Nederland doorgaans maximaal 4 weken zonder incident) is cameratoezicht onrechtmatig.

## Controle achteraf

- Controleer fysiek of de deuren van de serverruimte en alle patchkasten goed in het slot vallen, voorzien zijn van werkende deurdrangers en of deurcontact-alarmen correct afgaan.
- Vergelijk de actuele lijst met geautoriseerde passen voor Zone 3 en Zone 4 met de HR-lijst van actieve medewerkers en verwijder overbodige rechten.
- Test de vluchtwegfunctie van de serverruimtedeur (openen van binnenuit zonder pas) en controleer het gedrag bij spanningsuitval (fail-safe/fail-secure conform brandveiligheidsplan).
- Verifieer dat CCTV-opnames versleuteld zijn opgeslagen, alleen toegankelijk zijn voor geautoriseerde functionarissen en automatisch na maximaal 28 dagen worden overschreven.
