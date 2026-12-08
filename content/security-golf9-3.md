---
id: security-soc-triage-false-positive-vs-true-positive
title: SOC-triage en het onderscheid tussen False Positive en True Positive
category: security
subcategory: Detectie
description: Gestructureerd beoordelen van SIEM- en EDR-meldingen om echte incidenten snel te scheiden van valse alarmen en geoorloofd beheerwerk.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, SIEM, EDR, SOC, Incidentrespons]
tags: [soc, triage, false positive, true positive, benign true positive, siem, alert, melding, incidentrespons, detectie, escalatie, security operations]
wp: [P2-K2-W1, P2-K2-W2]
related: [logbeheer-siem-concept, edr-xdr-antivirus-detectie, incidentrespons-fasen, security-threat-hunting-hypothese-logonderzoek-basis]
status: general
errorcodes: []
source: NCSC-NL en NIST SP 800-61 Incident Response Richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Security Operations Center (SOC) of beheerteam ontvangt dagelijks tientallen tot duizenden meldingen uit SIEM-, EDR- en firewallsystemen. Met een vaste triageprocedure bepaal je binnen enkele minuten of een alert wijst op een echte dreiging (True Positive), een geautoriseerde maar opvallende actie (Benign True Positive) of een onterechte detectie (False Positive). Zo voorkom je dat echte aanvallen ondergesneeuwd raken door alertmoeheid.

## Classificatie en beslistabel

Triage draait niet om gokken, maar om het verzamelen van context rondom vijf kernvragen: wie voerde de actie uit, op welk systeem, via welk proces, op welk tijdstip en was er een goedgekeurde wijziging of gebruikersactie? Alleen de combinatie van die feiten bepaalt de classificatie.

| Classificatie | Betekenis | Typisch signaal | Vervolgactie |
|---|---|---|---|
| True Positive (TP) | Kwaadaardige of ongeautoriseerde activiteit bevestigd | Onbekend script vanuit mailbijlage, aanmelding uit onlogisch land, uitschakelen EDR | Direct escaleren naar incidentrespons en containment starten |
| Benign True Positive (BTP) | Detectieregel ging terecht af, maar de actie is legitiem | Beheerder draait PowerShell-script met openstaand wijzigingsnummer (RFC) | Verifiëren bij uitvoerder, documenteren en sluiten |
| False Positive (FP) | Detectieregel sloeg onterecht aan op normaal gedrag | Backup-agent triggert ten onrechte ransomware-regel door snelle bestandstoegang | Sluiten met onderbouwing en tuningvoorstel voor SIEM-regel indienen |
| Onbekend / Escalerend | Context ontbreekt of bewijs spreekt elkaar tegen | Dienstaccount logt buiten kantooruren in zonder bekende onderhoudstaak | Opschalen naar Tier 2 of securityspecialist en extra logs opvragen |

***

## Triage-stappen en invulsjabloon

Werk elke melding in dezelfde volgorde af voordat je de status wijzigt. Kijk nooit alleen naar de titel van het alert, maar inspecteer altijd de onderliggende procesboom, netwerkverbindingen en accountgegevens.

```text safe
=== SOC TRIAGE SJABLOON ===
Alert-ID / Ticketnummer : [INC-YYYY-XXXX]
Bron & Regelnaam        : [SIEM / EDR / Firewall + exacte regel]
Tijdstip (UTC + lokaal) : [YYYY-MM-DD HH:MM UTC]
Betrokken asset         : [Hostnaam, IP-adres, rol: werkstation/server]
Betrokken account       : [Gebruikersnaam, rechtenniveau, MFA-status]

1. CONTEXTCHECK
- Proces & parent       : [Bijv. outlook.exe -> winword.exe -> powershell.exe]
- Commandoregel / hash  : [Volledige parameters of SHA-256 hash]
- Netwerkdoel           : [Bestemmings-IP, domein, poort, land]
- Wijziging / RFC       : [Ja/Nee + ticketnummer indien beheeractie]

2. VERIFICATIE
- Komt gedrag vaker voor op dit systeem?          [Ja/Nee]
- Is de actie bevestigd via out-of-band contact?  [Ja/Nee/Niet nodig]
- Zijn er gerelateerde alerts op andere hosts?    [Ja/Nee]

3. CLASSIFICATIE & BESLUIT
- Oordeel               : [True Positive / Benign True Positive / False Positive]
- Onderbouwing (1-3 zin): [Korte feitelijke motivatie op basis van logs]
- Actie                 : [Containment / Escalatie Tier 2 / Sluiten + Tuning]
```

## Voorbeeld

Hieronder zie je een uitgewerkte triage van een EDR-alert waarbij een gebruiker een onbekend PowerShell-commando startte kort na het openen van een factuurbijlage.

```text output
Alert-ID: SOC-2026-4182 | Bron: EDR - Suspicious Encoded PowerShell
Tijdstip: 2026-11-18 09:14:22 UTC | Host: WKS-FIN-014 (10.20.4.58)
Account : m.devries (Standaardgebruiker, afdeling Financiën)

Procesketen:
  OUTLOOK.EXE (PID 4120)
   -> WINWORD.EXE (PID 6844) "Factuur_achterstallig.docm"
    -> CMD.EXE (PID 7012)
     -> POWERSHELL.EXE (PID 7088) -nop -w hidden -enc SQBFAFgA...

Netwerkverkeer binnen 4 seconden na start:
  10.20.4.58:51842 -> 185.220.x.x:443 (nieuw geregistreerd domein, geen categorisatie)

Verificatie:
  - Geen geplande wijziging of beheeractiviteit op WKS-FIN-014.
  - Afdeling Financiën gebruikt geen PowerShell met verborgen venster.
  - Telefonisch contact met m.devries bevestigt openen van macro in e-mailbijlage.

Oordeel : TRUE POSITIVE (Hoge prioriteit)
Actie   : Werkstation direct in EDR-isolatie geplaatst, sessietokens ingetrokken en
          geëscaleerd naar incidentrespons voor forensisch onderzoek.
```

## Veelvoorkomende fouten

- **Een alert sluiten op basis van onderbuikgevoel**: een bekende gebruikersnaam of een werkdag tussen 09:00 en 17:00 betekent niet dat een actie legitiem is; aanvallers werken juist vaak tijdens kantooruren om op te gaan in normaal verkeer.
- **Alleen via e-mail verifiëren bij een mogelijk gecompromitteerd account**: als een aanvaller toegang heeft tot de mailbox, beantwoordt de aanvaller zelf jouw controlevraag met dat alles klopt. Gebruik altijd een alternatief kanaal zoals telefoon.
- **Herhaalde False Positives blind wegklikken zonder tuning**: als een regel elke nacht dertig keer afgaat op dezelfde backupsoftware, raakt het team afgestompt en mist het de echte melding ertussen.
- **Tijdzones door elkaar halen**: SIEM-logs staan vaak in UTC terwijl endpointlogs of meldingen van gebruikers in lokale tijd staan, waardoor gebeurtenissen ten onrechte los van elkaar lijken te staan.

## Controle achteraf

- Controleer of elke gesloten melding een korte feitelijke onderbouwing bevat zodat een collega het besluit zonder heronderzoek kan navolgen.
- Controleer bij een False Positive of er een wijzigingsverzoek ligt om de detectieregel gericht te verfijnen zonder de dekking te verzwakken.
- Controleer bij een True Positive of alle gekoppelde assets, accounts en vergelijkbare meldingen uit de afgelopen 24 uur zijn meegenomen in het incidentticket.
---
id: security-threat-hunting-hypothese-logonderzoek-basis
title: Threat hunting basis met hypothesen en gericht logonderzoek
category: security
subcategory: Detectie
description: Proactief speuren naar verborgen aanvallers in logbestanden aan de hand van een toetsbare hypothese, zonder te wachten op automatische alerts.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, SIEM, EDR, Logging, Threat Hunting]
tags: [threat hunting, hypothese, logonderzoek, siem, ioc, ttp, mitre att&ck, detectie, proactief, eventlogs, security monitoring, jagen]
wp: [P2-K2-W1, P2-K2-W2]
related: [logbeheer-siem-concept, edr-xdr-antivirus-detectie, security-soc-triage-false-positive-vs-true-positive, security-incident-containment-isolatie-netwerk-endpoint]
status: general
errorcodes: []
source: NCSC-NL en NIST SP 800-61 Incident Response Richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard detectieregels vangen bekende aanvallen af, maar geavanceerde aanvallers gebruiken vaak legitieme beheertools (Living off the Land) waardoor geen enkel alarm afgaat. Met threat hunting zoek je proactief in logbronnen naar sporen van verdacht gedrag voordat er een alert bestaat. Het resultaat is óf het vroegtijdig ontdekken van een indringer, óf het structureel verbeteren van logging en detectieregels.

## Hoe werkt hypothesegedreven threat hunting

Goede threat hunting begint niet met willekeurig scrollen door duizenden logregels, maar met een concrete, toetsbare aanname (hypothese). Die hypothese baseer je op actuele dreigingsinformatie, bekende technieken uit MITRE ATT&CK of kwetsbaarheden in de eigen omgeving. Daarna bepaal je welke logbronnen het bewijs moeten bevatten en filter je het normale achtergrondverkeer weg.

| Hunt-type | Startpunt | Sterkte | Beperking |
|---|---|---|---|
| Hypothesegedreven (TTP) | Aanvalstechniek zoals geplande taken voor persistentie | Vindt nieuwe varianten zonder bekende hash of IP | Vereist kennis van normale systeemwerking |
| Indicatorgedreven (IOC) | Bekende kwaadaardige domeinen, IP-adressen of hashes | Snel en eenvoudig uit te voeren in SIEM | Aanvallers wisselen snel van infrastructuur |
| Afwijkingsgedreven (Baseline) | Zeldzame processen, nieuwe services of ongewone poorten | Ontdekt onverwachte afwijkingen in grote omgevingen | Geeft in het begin relatief veel ruis |
| Kroonjuweelgericht | Kritieke assets zoals domeincontrollers of backupsystemen | Directe focus op de grootste bedrijfsrisico's | Laat minder kritieke werkstations buiten beeld |

***

## Basisworkflow en onderzoeksjabloon

Werk een hunt altijd in een afgebakend tijdvak uit (bijvoorbeeld de laatste 7 of 30 dagen) en leg vast welke databronnen ontbreken. Een ontbrekende logbron is zelf al een waardevolle bevinding voor het verbeteren van de zichtbaarheid.

```text safe
=== THREAT HUNTING WERKBLAD ===
Hunt-ID & Datum         : [HUNT-YYYY-MM-DD-01]
Hypothese               : [Als een aanvaller persistentie zoekt op Windows-werkstations,
                           dan zien we nieuwe Scheduled Tasks die starten vanuit
                           gebruikersmappen zoals AppData of Temp.]
Gekoppelde techniek     : [MITRE ATT&CK T1053.005 - Scheduled Task]
Scope & Tijdvak         : [Alle werkstations in OU Kantoor | Laatste 14 dagen]

1. BENODIGDE LOGBRONNEN
- Primair               : [Windows Security Event 4698 / Sysmon Event ID 1]
- Ondersteunend         : [EDR-proceslogs, DNS-querylogs]
- Zichtbaarheidscheck   : [Wordt Event 4698 overal gelogd en doorgestuurd? Ja/Nee]

2. ZOEKCRITERIA & FILTERING
- Zoekfilter            : [Taakactie bevat \Users\ of \Temp\ of powershell.exe]
- Uitsluitingen         : [Bekende software-updaters op geverifieerd pad]

3. UITKOMST & OPVOLGING
- Aantal unieke hits    : [Aantal na ontdubbelen]
- Gevonden incident?    : [Ja -> INC-nummer / Nee]
- Verbeteractie         : [Nieuwe SIEM-detectieregel of ontbrekende logging aanzetten]
```

## Voorbeeld

Hieronder zie je een verkorte uitvoer van een SIEM-zoekopdracht die zoekt naar Windows-geplande taken die uitvoerbare bestanden starten vanuit gebruikersschrijfbare mappen.

```text output
[HUNT-2026-11-12] Query: EventID=4698 AND (TaskCommand CONTAINS "\AppData\" OR "\Temp\")
Periode: 2026-10-29 t/m 2026-11-12 | Onderzochte hosts: 214 | Totale events: 1.482

Na uitsluiten bekende updaters (Teams, Zoom, OneDrive): 3 unieke treffers

1) Host: WKS-ADM-09 | Account: j.bakker | Taak: "PDFHelperSync"
   Pad : C:\Users\j.bakker\AppData\Local\Temp\upd_helper.exe (niet ondertekend)
   Status: VERDACHT -> Direct doorgespeeld als INC-2026-4091

2) Host: WKS-DEV-03 | Account: r.koster | Taak: "LocalBuildClean"
   Pad : C:\Users\r.koster\AppData\Local\Scripts\clean.ps1
   Status: BEVESTIGD LEGITIEM (eigen ontwikkelscript, beleid besproken met team)

3) Logkloof ontdekt: 18 laptops in buitendienst stuurden geen EventID 4698 naar SIEM.
   Opvolging: Auditbeleid via GPO aangescherpt en nieuwe detectieregel voor
              niet-ondertekende taken uit Temp in productie genomen.
```

## Veelvoorkomende fouten

- **Hunts starten zonder duidelijke hypothese**: zonder concrete vraag verlies je uren in grote hoeveelheden logdata zonder reproduceerbaar resultaat.
- **Vergeten de logdekking vooraf te controleren**: als een zoekopdracht nul resultaten geeft, betekent dat niet automatisch dat het netwerk schoon is; soms staat de benodigde auditinstelling simpelweg uit.
- **Dezelfde handmatige hunt elke maand herhalen zonder automatisering**: een succesvolle hunt moet waar mogelijk worden omgezet in een permanente SIEM- of EDR-detectieregel.
- **Alleen op bekende IOC-lijsten jagen**: een aanvaller verandert een IP-adres of bestandshash in seconden; focussen op gedrag (TTP's) levert veel duurzamere detectie op.

## Controle achteraf

- Controleer of de gebruikte zoekopdracht, tijdsperiode en uitgesloten processen zijn vastgelegd zodat de hunt herhaalbaar is.
- Controleer of gevonden blinde vlekken in logging (zoals ontbrekende Sysmon- of Security-events) als verbeterpunt bij systeembeheer zijn aangemeld.
- Controleer of een nieuwe detectieregel eerst op ruis is getest voordat deze naar het SOC wordt doorgestuurd.
---
id: security-email-bec-ceo-fraude-herkennen-voorkomen
title: Business Email Compromise en CEO-fraude herkennen en voorkomen
category: security
subcategory: Incidentrespons
description: Herkennen, verifiëren en technisch blokkeren van gerichte e-mailfraude zoals CEO-fraude en gewijzigde leveranciersfacturen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, E-mail, Identity, Incidentrespons]
tags: [bec, business email compromise, ceo fraude, factuurfraude, phishing, spoofing, lookalike domein, mfa, e-mailbeveiliging, social engineering, betalingscontrole, incidentrespons]
wp: [P2-K2-W1, P2-K2-W2]
related: [phishingincident-procedure, emailbeveiliging-spf-dkim-dmarc, incidentrespons-fasen, security-soc-triage-false-positive-vs-true-positive]
status: general
errorcodes: []
source: NCSC-NL en NIST SP 800-61 Incident Response Richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij Business Email Compromise (BEC) gebruiken aanvallers geen massale spam of opvallende malware, maar overtuigende e-mails die zich voordoen als de directie, een collega of een vaste leverancier. Omdat er vaak geen besmette bijlage aanwezig is, glippen deze berichten gemakkelijk langs standaard spamfilters. Deze procedure helpt IT-beheerders en servicedeskmedewerkers om BEC snel te herkennen, een eventuele accountovername te stoppen en schade te voorkomen.

## Kenmerken en beslistabel voor BEC-varianten

BEC komt grofweg voor in twee technische vormen: spoofing of lookalike-domeinen van buitenaf, en misbruik van een echt overgenomen mailboxaccount. De tweede variant is extra gevaarlijk omdat SPF, DKIM en DMARC dan gewoon slagen.

| BEC-variant | Typisch signaal | Technisch aanknopingspunt | Directe maatregel |
|---|---|---|---|
| CEO-fraude (spoofing / lookalike) | Spoedbetaling of vertrouwelijke overname buiten normale procedure | Afwijkend `Reply-To`-adres of net ander domein zoals `bedrijf-nl.com` | Afzenderdomein blokkeren, waarschuwing uitsturen en DMARC-beleid aanscherpen |
| Factuurfraude via gehackte leverancier | Echte lopende maildraad met plotseling nieuw IBAN-nummer | E-mail komt wel van echt leveranciersdomein, maar bevat afwijkende bankgegevens | Betaling blokkeren en leverancier terugbellen op eerder bekend telefoonnummer |
| Overgenomen interne mailbox | Collega verstuurt vreemde betalingsverzoeken of phishing naar contacten | Verdachte inboxregels (verbergen/doorsturen), onbekende login-locatie of OAuth-app | Sessies intrekken, wachtwoord en MFA resetten, inboxregels opschonen |
| Display-name spoofing | Naam van directeur zichtbaar, maar afzender is gratis webmailadres | `From`-weergavenaam wijkt af van daadwerkelijk e-mailadres | Banner voor externe e-mail aanzetten en afzender blokkeren |

***

## Controle- en responssjabloon bij vermoeden van BEC

Controleer bij een verdacht financieel verzoek altijd zowel de technische e-mailheaders als de configuratie van de betrokken mailbox. Stop niet nadat één mail is verwijderd: zoek of de aanvaller stille regels heeft achtergelaten.

```text safe
=== BEC CONTROLE- & RESPONSCHECKLIST ===
Melding / Ticket        : [INC-YYYY-XXXX]
Gemeld door             : [Naam medewerker + afdeling]
Is er al geld betaald?  : [Ja -> DIRECT bank en directie alarmeren / Nee]

1. HEADER- EN DOMEINCONTROLE
- Weergavenaam vs From  : [Komt het exacte adres overeen met de verwachte afzender?]
- Reply-To adres        : [Wijkt Reply-To af van From? Ja/Nee]
- SPF / DKIM / DMARC    : [Pass / Fail / Softfail]
- Lookalike-domein      : [Vergelijk letter voor letter op verwisselingen zoals rn/m of l/I]

2. ACCOUNT- EN MAILBOXCONTROLE (INDIEN INTERN OF VERDACHT)
- Aanmeldlogs (7 dagen) : [Onbekend IP, land, legacy-protocol zoals IMAP/POP?]
- Inboxregels           : [Regels die trefwoorden zoals "factuur", "IBAN" of "fraude"
                           verplaatsen naar RSS-feeds of Verwijderde items?]
- Doorstuurinstellingen : [Extern doorstuuradres actief op mailbox- of tenantniveau?]
- Gekoppelde apps       : [Onbekende OAuth-apps met Mail.Read of Mail.Send rechten?]

3. BEPERKEN & VOORKOMEN
- Actie mailgateway     : [Verwijder bericht uit alle mailboxen + blokkeer afzender/domein]
- Actie identity        : [Revoke sessions + wachtwoordreset + phishingbestendige MFA]
- Actie financieel      : [Altijd vierogenprincipe en telefonische verificatie via bekend nummer]
```

## Voorbeeld

Hieronder staat het onderzoeksresultaat van een melding waarbij de financiële administratie een gewijzigd rekeningnummer ontving vanaf een ogenschijnlijk vertrouwd e-mailadres.

```text output
[BEC-ANALYSE] Ticket: INC-2026-4219 | Onderwerp: "RE: Openstaande factuur #88412"

Header-inspectie:
  From         : "Jan Vermeer - Leverancier BV" <j.vermeer@leverancler-bv.nl>
  Reply-To     : finance-desk@leverancler-bv.nl
  Authentication-Results: spf=pass dkim=pass dmarc=pass (voor domein leverancler-bv.nl)
  Domeinleeftijd: leverancler-bv.nl geregistreerd 2 dagen geleden (letter 'i' vervangen door 'l')

Impactcontrole in e-mailgateway:
  - 2 medewerkers op Financiën ontvingen vergelijkbaar bericht.
  - Geen interne mailbox gecompromitteerd (aanmeldlogs en inboxregels schoon).
  - Telefonisch contact met leverancier via nummer uit leveranciersregister bevestigt fraude.

Genomen maatregelen:
  1. Betaling van EUR 18.450 tijdig geblokkeerd vóór bankverwerking.
  2. Domein leverancler-bv.nl geblokkeerd in mailgateway en berichten gepurged.
  3. Melding gedaan bij leverancier zodat zij hun eigen omgeving kunnen controleren.
```

## Veelvoorkomende fouten

- **Vertrouwen op een geslaagde SPF-, DKIM- en DMARC-check bij een lookalike-domein**: een aanvaller die zelf een gelijkend domein registreert, stelt daar moeiteloos geldige DNS-records voor in.
- **Terugbellen naar het telefoonnummer onderaan de verdachte e-mail**: aanvallers passen ook de e-mailhandtekening aan met een eigen telefoonnummer; gebruik altijd een nummer uit het eigen CRM- of leveranciersbestand.
- **Alleen het wachtwoord resetten bij een overgenomen mailbox**: zolang actieve sessietokens, kwaadaardige OAuth-apps en verborgen doorstuurregels blijven staan, behoudt de aanvaller toegang.
- **Geen waarschuwing sturen naar collega's van de afdeling**: bij BEC worden vaak meerdere medewerkers binnen Financiën of HR tegelijk benaderd.

## Controle achteraf

- Controleer of verdachte e-mails uit alle mailboxen binnen de organisatie zijn verwijderd en of het frauduleuze domein op de blokkeerlijst staat.
- Controleer bij een gecompromitteerd account of MFA is afgedwongen, legacy-authenticatie uitstaat en alle verdachte inbox- en doorstuurregels definitief zijn gewist.
- Controleer of de afdeling Financiën het vierogenprincipe voor rekeningnummerwijzigingen actief toepast en of een eventuele poging is gemeld bij de Fraudehelpdesk of bank.
---
id: security-cloud-misconfiguratie-publieke-buckets-voorkomen
title: Cloudmisconfiguraties en publieke opslagbuckets voorkomen
category: security
subcategory: Cloudbeveiliging
description: Voorkomen, opsporen en veilig herstellen van onbedoeld publiek toegankelijke cloudopslag zoals S3-buckets en Azure Blob-containers.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, Cloud, IAM, Object Storage, Auditing]
tags: [cloudbeveiliging, cloud misconfiguratie, publieke bucket, s3, blob storage, datalek, iam, least privilege, access control, cspm, encryptie, auditlog]
wp: [P2-K2-W1, P2-K2-W2]
related: [logbeheer-siem-concept, incidentrespons-fasen, security-threat-hunting-hypothese-logonderzoek-basis, security-incident-containment-isolatie-netwerk-endpoint]
status: general
errorcodes: []
source: NCSC-NL en NIST SP 800-61 Incident Response Richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een van de meest voorkomende oorzaken van grote datalekken in de cloud is geen geavanceerde zero-day, maar een eenvoudige misconfiguratie: een opslagbucket of container die per ongeluk openbaar leesbaar of schrijfbaar staat. Geautomatiseerde scanners op internet vinden zulke buckets vaak binnen minuten. Deze procedure beschrijft hoe je cloudopslag veilig inricht, publieke blootstelling voorkomt en juist handelt wanneer je toch een open bucket ontdekt.

## Risiconiveaus en beslistabel voor cloudopslag

Niet elke bucket heeft hetzelfde doel. Statische websitebestanden mogen soms openbaar gelezen worden (bij voorkeur via een CDN), terwijl backups, exports en klantgegevens nooit direct publiek bereikbaar mogen zijn.

| Configuratietoestand | Risico | Wat kan misgaan | Vereiste maatregel |
|---|---|---|---|
| Publiek leesbaar en schrijfbaar | Kritiek | Diefstal van data, plaatsen van malware of cryptominers op jouw kosten | Direct publieke toegang blokkeren en toegangslogs onderzoeken op datalek |
| Publiek leesbaar (Listing of Get) | Hoog | Iedereen kan bestanden opsommen en downloaden, inclusief privégegevens | Direct afschermen, beleid op accountniveau afdwingen en impact vaststellen |
| Alleen toegankelijk met lange SAS-/pre-signed URL zonder verloop | Middel | Gelekte link blijft onbeperkt geldig voor derden | Link intrekken, korte geldigheidsduur afdwingen en toegang via IAM regelen |
| Privé met Block Public Access en least-privilege IAM | Laag | Alleen expliciet geautoriseerde rollen of applicaties hebben toegang | Periodiek auditen en toegangslogging naar SIEM behouden |

***

## Beveiligingschecklist en herstelsjabloon

Pas beveiliging bij voorkeur niet alleen per losse bucket toe, maar dwing een standaardblokkade af op account- of abonnementsniveau. Controleer voordat je instellingen wijzigt bij een incident altijd eerst of toegangslogging actief is, zodat je bewijs veiligstelt.

```text safe
=== CLOUD STORAGE HARDENING & HERSTELCHECKLIST ===
Cloudomgeving / Account : [AWS Account / Azure Subscription / GCP Project]
Bucket / Container      : [Exacte naam + regio]
Eigenaar & Dataklasse   : [Teamnaam | Openbaar / Intern / Vertrouwelijk / Persoonsgegevens]

1. PREVENTIEVE BASISINSTELLINGEN
- Accountbrede blokkade : [Block Public Access / AllowBlobPublicAccess = false]
- Toegangsmodel         : [Alleen IAM-rollen met least privilege; schakel losse ACL's uit]
- Versleuteling         : [Encryptie at-rest (AES-256/KMS) + HTTPS/TLS in-transit verplicht]
- Logging & Versioning  : [Data-toegangslogs naar centrale SIEM + versioning voor herstel]
- Netwerkbeperking      : [Private Endpoint / VPC Endpoint waar applicatie dit ondersteunt]

2. ACTIEPLAN BIJ GEVONDEN PUBLIEKE BUCKET
- Stap 1 (Bewijs)       : [Maak kopie van huidige bucketpolicy en toegangslogs]
- Stap 2 (Afsluiten)    : [Schakel publieke toegang direct uit op bucket- of accountniveau]
- Stap 3 (Impact)       : [Controleer welke objecten publiek stonden en of externe IP's
                           bestanden hebben gedownload]
- Stap 4 (Geheimen)     : [Roteer direct wachtwoorden, API-keys of certificaten die in de
                           bucket stonden]
- Stap 5 (Meldplicht)   : [Informeer Functionaris Gegevensbescherming bij persoonsgegevens]
```

## Voorbeeld

Hieronder zie je de uitvoer van een cloud-securityscan (CSPM) en het bijbehorende logonderzoek nadat een tijdelijke migratiebucket onbedoeld op openbaar bleef staan.

```text output
[CSPM-AUDIT] Bevinding: HIGH - Public Read Access Enabled
Resource  : storage-prod-klantexport-2026 (Regio: eu-west-1)
Beleid    : Principal "*" had actie "Object:Get" en "Object:List" toegestaan
Ontdekt op: 2026-11-22 14:05 UTC | Gewijzigd op: 2026-11-22 11:40 UTC door svc-deploy

Onderzoek toegangslogs (11:40 - 14:12 UTC):
  - 14:07 UTC: Publieke toegang ingetrokken via accountpolicy BlockPublicAccess=ON.
  - 12:19 UTC: Externe IP 45.155.x.x voerde ListObjects uit (200 OK).
  - 12:20 UTC: Externe IP 45.155.x.x downloadde "klanten_q3.csv" (200 OK, 14 MB).

Conclusie & Opvolging:
  - Bevestigd datalek van persoonsgegevens -> Direct gemeld bij Security Officer en FG
    binnen de 72-uurs AVG-termijn.
  - Deploy-pipeline aangepast met verplichte policy-check (IaC-scan) vóór uitrol.
```

## Veelvoorkomende fouten

- **Een bucket "tijdelijk" openzetten tijdens testen of migreren**: tijdelijke uitzonderingen worden vaak vergeten en binnen enkele minuten gevonden door geautomatiseerde scanners.
- **Alleen op objectniveau afschermen terwijl het bucketbeleid nog openstaat**: een brede policy op bucketniveau of een wildcard (`*`) kan strengere objectrechten overschrijven.
- **Geen data-event logging aanzetten**: zonder toegangslogs kun je achteraf niet aantonen of gegevens wel of niet zijn gedownload, waardoor je juridisch vaak van het slechtste scenario moet uitgaan.
- **Bestanden direct verwijderen zonder log- en inhoudsanalyse**: door direct te wissen verlies je overzicht over welke klantgegevens of API-sleutels precies gelekt zijn.

## Controle achteraf

- Controleer met een externe test zonder inloggegevens of de bucket-URL daadwerkelijk een foutmelding `403 Forbidden` teruggeeft.
- Controleer of accountbrede blokkering van publieke toegang actief staat en of afwijkingen automatisch een alert in de SIEM of CSPM genereren.
- Controleer of Infrastructure-as-Code templates (zoals Terraform of Bicep) vooraf automatisch worden gescand op publieke rechten voordat een wijziging wordt uitgerold.
---
id: security-incident-containment-isolatie-netwerk-endpoint
title: Incident containment met netwerkisolatie en endpoint-quarantaine
category: security
subcategory: Incidentrespons
description: Snel indammen van een actief securityincident door endpoints en netwerksegmenten gecontroleerd te isoleren zonder forensisch bewijs te vernietigen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, EDR, Netwerk, Firewall, Incidentrespons]
tags: [containment, isolatie, quarantaine, endpoint isolatie, netwerksegmentatie, edr, incidentrespons, ransomware, laterale beweging, vlan, firewall, forensisch bewijs]
wp: [P2-K2-W1, P2-K2-W2]
related: [incidentrespons-fasen, edr-xdr-antivirus-detectie, security-soc-triage-false-positive-vs-true-positive, security-threat-hunting-hypothese-logonderzoek-basis]
status: general
errorcodes: []
source: NCSC-NL en NIST SP 800-61 Incident Response Richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een True Positive incident zoals ransomware of ongeautoriseerde toegang is bevestigd, is snelheid cruciaal. Het doel van containment (indamming) is het direct stoppen van verdere verspreiding (laterale beweging) en data-exfiltratie, terwijl je kritieke bedrijfsprocessen zo goed mogelijk beschermt en vluchtig geheugen of logbestanden voor onderzoek intact laat.

## Isolatiemethoden en beslistabel

Niet elk incident vraagt om het uittrekken van de stekker. Een verkeerde containment-actie kan vluchtig bewijs in RAM wissen of een aanvaller waarschuwen voordat alle gecompromitteerde accounts bekend zijn. Kies de isolatiemethode op basis van het systeemtype en de urgentie.

| Situatie | Aanbevolen isolatiemethode | Voordeel | Aandachtspunt |
|---|---|---|---|
| Besmet werkstation met actieve EDR-agent | EDR-hostisolatie (network containment) | Blokkeert al het verkeer behalve beheerverbinding met EDR-console | Werkstation blijft aan, zodat forensische data uit RAM beschikbaar blijft |
| Systeem zonder EDR of verbroken EDR-agent | Switchpoort uitschakelen of naar quarantaine-VLAN verplaatsen | Directe netwerkscheiding op laag 2 zonder fysieke toegang tot werkplek | Controleer of wifi-interface niet automatisch de verbinding overneemt |
| Actieve data-exfiltratie of C2-verkeer | Firewallblokkade op uitgaand IP/domein + DNS sinkhole | Stopt communicatie voor alle hosts in het netwerk tegelijk | Aanvaller kan uitwijken naar een tweede C2-domein; blijf monitoren |
| Gedeelde server of domeincontroller | Gecoördineerde segmentatie, blokkeren beheerpoorten (SMB/RDP) en accountbeperking | Voorkomt onnodige uitval van het hele bedrijf terwijl verspreiding stopt | Stem direct af met incidentmanager en systeembeheer |

***

## Containment-stappenplan en logboek-sjabloon

Documenteer elke isolatiestap met een exact tijdstip in UTC. Zo weet het onderzoeksteam later precies welke netwerkverbindingen vóór en na de ingreep plaatsvonden.

```text safe
=== INCIDENT CONTAINMENT LOGBOEK ===
Incidentnummer          : [INC-YYYY-XXXX]
Incidentmanager         : [Naam + contactnummer]
Type dreiging           : [Ransomware / Credential theft / Webshell / Malware]

1. KORTE-TERMIJN CONTAINMENT (DIRECT)
- Endpoint-isolatie     : [Hostnamen in EDR-quarantaine + tijdstip UTC]
- Netwerkmaatregel      : [Quarantaine-VLAN / firewallregel / geblokkeerde C2-IP's]
- Identity-maatregel    : [Betrokken accounts geblokkeerd + actieve sessies ingetrokken]
- Fysieke status        : [Systeem AAN laten voor RAM-acquisitie; niet herstarten]

2. BEWIJSBEHOUD & SCOPEBEPALING
- Vluchtige data        : [EDR live-response / geheugendump / actieve processen opgeslagen]
- Gerelateerde hosts    : [Gecontroleerd op laterale beweging via SMB, RDP, WinRM, SSH]
- Backups beschermd?    : [Offline/immutable backup gecontroleerd en losgekoppeld van risico]

3. VRIJGAVECRITERIA (NA HERSTEL)
- Oorzaak verholpen?    : [Kwetsbaarheid gepatcht of besmette host schoon herinstalleerd]
- Monitoring actief?    : [Extra SIEM/EDR-regels op IOC's en betrokken accounts actief]
- Akkoord heraansluiten : [Naam incidentmanager + datum/tijd]
```

## Voorbeeld

Hieronder staat het verloop van een snelle containment nadat op een bestandsserver verdachte SMB-scans en versleuteling van bestanden werden gedetecteerd.

```text output
[CONTAINMENT-LOG] INC-2026-4305 | Starttijd: 2026-11-28 21:12 UTC

21:13 UTC - EDR-alert bevestigd: massale bestandsnaamwijziging op FS-APP-02 vanaf
            werkstation WKS-VERK-11 via account a.jansen.
21:14 UTC - WKS-VERK-11 geplaatst in EDR-hostisolatie (bevestigd: status Isolated).
21:15 UTC - Account a.jansen gedeactiveerd in Active Directory en alle cloud-sessies
            ingetrokken (Revoke-SignInSessions).
21:17 UTC - Firewallregel toegevoegd: SMB (TCP 445) en RDP (TCP 3389) tussen
            werkstation-VLAN 20 en server-VLAN 40 tijdelijk geblokkeerd.
21:20 UTC - FS-APP-02 op netwerkniveau in quarantaine-VLAN geplaatst; server bleef
            draaien voor geheugen- en logextractie.
21:24 UTC - Immutable backupserver gecontroleerd: geen ongeautoriseerde toegang,
            laatste schone snapshot van 20:00 UTC intact.

Resultaat : Verspreiding binnen 12 minuten gestopt; 1 werkstation en 1 map op FS-APP-02
            geraakt, overige 18 servers en backups volledig ongeschonden.
```

## Veelvoorkomende fouten

- **Een besmette computer direct uitzetten of herstarten**: daardoor gaat vluchtig bewijs in het werkgeheugen verloren en kan versleuteling of een herstart-trigger het herstel juist bemoeilijken.
- **Alleen de netwerkkabel loshalen bij een laptop met wifi**: de laptop schakelt vaak direct over op wifi of mobiele hotspot waardoor de aanvaller verbonden blijft.
- **Vergeten het gecompromitteerde account en sessietokens te blokkeren**: als alleen de laptop wordt geïsoleerd maar het wachtwoord of token bruikbaar blijft, logt de aanvaller gewoon vanaf een ander apparaat weer in.
- **Een geïsoleerd systeem te vroeg weer aansluiten**: zonder volledige opruiming (eradication) of schone herinstallatie kan een achtergebleven backdoor het netwerk opnieuw besmetten.

## Controle achteraf

- Controleer in zowel de EDR-console als de firewall- en switchlogs of er daadwerkelijk geen ongewenst verkeer meer vertrekt vanaf de geïsoleerde systemen.
- Controleer of alle gebruikte accounts, dienstaccounts en beheerwachtwoorden die mogelijk zijn blootgesteld zijn gereset voordat systemen terugkeren in productie.
- Controleer na herstel via extra monitoring (minimaal 7 tot 14 dagen) of dezelfde indicatoren of onbekende aanmeldingen niet opnieuw opduiken.
