---
id: serviceaccounts-eigenaarschap-levenscyclus
title: Serviceaccounts en workload-identiteiten veilig beheren
category: security
subcategory: Identiteit en toegang
description: Richt niet-menselijke accounts in met een eigenaar, minimaal benodigde rechten, controleerbare credentials en een beëindigingsprocedure.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [IAM, serviceaccounts, workload identity]
tags: [serviceaccount, workload identity, least privilege, eigenaar, credentialrotatie, lifecycle]
related: [cia-triad-least-privilege, sql-gebruikers-rollen-rechten, entra-enterprise-app-permissies-beoordelen, gelekte-api-sleutel-incidentprocedure]
status: general
source: NIST SP 800-53 Rev. 5 - Account Management (AC-2) | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | official | 2026-12-01
---
## Doel en afbakening

Een serviceaccount of workload-identiteit voert taken uit namens een applicatie, geplande taak, integratie of platform. Zonder menselijke eigenaar kunnen rechten en credentials blijven bestaan nadat de workload is gewijzigd of verwijderd. De precieze accountvorm verschilt per platform; dit artikel beschrijft een controleproces, geen universele configuratie.

## Inrichten of overnemen

1. **Wijs een eigenaar en vervanger aan.** Leg de technische eigenaar, bedrijfsfunctie, contactroute en verantwoordelijke dienst vast. Een account zonder bereikbare eigenaar is een bevinding.
2. **Leg doel en gebruik vast.** Noteer welke workloads het account gebruiken, in welke omgevingen, vanaf welke beheergrenzen en welke gegevens of functies nodig zijn.
3. **Kies de passende identiteit.** Gebruik waar de omgeving dat ondersteunt een beheerde of kortlevende workload-identiteit. Als een geheim noodzakelijk is, bewaar het in een goedgekeurde secrets-oplossing en documenteer rotatie en herstel.
4. **Ken minimale rechten toe.** Beperk rechten tot de beschreven taak en omgeving. Gebruik waar mogelijk afzonderlijke identiteiten voor productie, test en onafhankelijke diensten; deel geen menselijke beheerdersaccount met een service.
5. **Beperk gebruikscontext.** Beperk netwerkpad, toegestane workload of aanmeldmethode wanneer het platform dit betrouwbaar ondersteunt. Behandel een beperking als extra controle, niet als vervanging voor minimaal benodigde rechten.
6. **Maak gebruik controleerbaar.** Zorg dat aanmeldingen en relevante acties aan de identiteit en workload gekoppeld kunnen worden. Leg vast wie waarschuwingen beoordeelt.

## Periodieke beoordeling

Controleer met een vaste frequentie en bij eigenaarswissel, migratie of incident:

- bestaat de workload nog en is het gebruik nog nodig;
- zijn eigenaar en vervanger actueel;
- komen toegekende rechten overeen met het huidige doel;
- zijn inactieve credentials, oude sleutels en dubbele accounts verwijderd of ingetrokken;
- zijn aanmeldingen en afwijkingen zichtbaar en worden ze opgevolgd;
- is de herstel- of rotatieprocedure getest zonder geheimen in tickets of logs te plaatsen.

Leg besluit, bevindingen, uitzonderingen en opvolgdatum vast. Een uitzondering krijgt een expliciete eigenaar en einddatum.

## Wijziging en uitfasering

Test een rechten- of credentialwijziging met de workload-eigenaar. Migreer consumers gecontroleerd, valideer de functionele taak en trek daarna de oude toegang in. Bij uitfasering: inventariseer consumers, schakel de identiteit volgens wijzigingsbeheer uit, controleer op onverwachte fouten en verwijder haar pas na de afgesproken bewaartermijn. Houd een herstelpad beschikbaar dat niet afhankelijk is van dezelfde ingetrokken identiteit.

> [!WAARSCHUWING] Verwijder een onbekend account niet uitsluitend omdat de naam oud lijkt. Bepaal eerst of productieprocessen ervan afhankelijk zijn; beperk zo nodig tijdelijk de rechten en escaleer naar de platformeigenaar.

## Veelvoorkomende fouten

- Een gedeeld account gebruiken waardoor acties niet naar een workload of eigenaar te herleiden zijn.
- Een brede rol laten staan omdat de eerste test met beperktere rechten niet is uitgevoerd.
- Een credential roteren zonder alle consumers te identificeren.
- Een uitzondering zonder einddatum of controle-eigenaar laten bestaan.

## Controle achteraf

Elke actieve niet-menselijke identiteit heeft een geldig doel en eigenaar, passende rechten, beheerde credentials, zichtbare activiteit en een uitvoerbare wijzigings- en beëindigingsroute.

---
id: privacyincident-eerste-triage-escalatie
title: Privacyincident met persoonsgegevens triëren en intern escaleren
category: security
subcategory: Incidentrespons
description: Leg een vermoeden van ongeautoriseerde toegang, verlies of openbaarmaking van persoonsgegevens vast en routeer het snel naar de juiste privacy- en incidentverantwoordelijken.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [privacy, incidentrespons, persoonsgegevens]
tags: [privacyincident, persoonsgegevens, datalek, DPO, incidentmelding, triage]
related: [incidentrespons-fasen, phishingincident-procedure, malware-ransomware-incident-procedure, bewijs-veiligstellen-forensisch, logbeheer-siem-concept]
status: general
source: EUR-Lex - Verordening (EU) 2016/679, artikel 33 | https://eur-lex.europa.eu/eli/reg/2016/679/oj | official | 2026-12-01
---
## Doel

Een privacyincident kan onder meer gaan over verlies, verkeerde verzending, onbevoegde inzage of ongewenste wijziging van persoonsgegevens. De servicedesk of beheerder hoeft niet zelf definitief vast te stellen of juridisch sprake is van een meldplichtig datalek. De taak is snel vastleggen, schade beperken binnen de bevoegdheid en escaleren volgens het privacy- en incidentproces.

## Eerste triage

1. **Registreer het vermoeden.** Noteer ontdekkingstijd, melder, betrokken dienst, type gebeurtenis en bekende impact. Kopieer geen persoonsgegevens naar een breed toegankelijk ticketsysteem.
2. **Beperk verdere blootstelling veilig.** Stop een nog lopende verkeerde verzending, verwijder openbaar gedeelde toegang of isoleer een getroffen systeem alleen volgens de bevoegdheden en procedures van de organisatie. Bewaar voldoende bewijs om de gebeurtenis te onderzoeken.
3. **Bepaal wat bekend en onbekend is.** Leg categorieën betrokken gegevens, aantallen of bandbreedte, betrokken personen of groepen, systemen, locaties, duur en vermoedelijke toegang vast. Markeer onbekende punten expliciet; vul ze niet met aannames.
4. **Escaleer direct intern.** Informeer de privacyfunctionaris/FG of DPO, incidentcoördinator en systeemeigenaar via de voorgeschreven route. Neem ook security, juridische zaken of communicatie op wanneer het proces dat voorschrijft.
5. **Bewaar tijdlijn en besluiten.** Leg vast wanneer de organisatie het incident ontdekte, welke acties zijn genomen, door wie en welke informatie nog wordt verzameld. Beperk toegang tot het incidentdossier.
6. **Volg instructies voor onderzoek en communicatie.** Laat de aangewezen privacyverantwoordelijke beoordelen welke externe meldingen of betrokkenencommunicatie van toepassing zijn. Stuur zelf geen bericht aan toezichthouders of betrokkenen tenzij je daarvoor bent aangewezen.

## Vervolg en afsluiting

Verzamel aanvullende feiten via de proceseigenaren, identiteits- en toegangslogs, mail- of applicatiebeheer en betrokken leveranciers. Beperk de verzameling tot wat nodig is en houd herkomst en integriteit van bewijs bij. Documenteer herstel, resterende risico's, oorzaak en corrigerende acties. Sluit pas af wanneer de eigenaar de impactbeoordeling, verplichte opvolging en preventieve acties heeft toegewezen.

> [!LET OP] De GDPR bevat termijnen en criteria voor meldingen door de verwerkingsverantwoordelijke. De toepasselijkheid en start van een termijn moeten door de bevoegde privacyrol worden beoordeeld; wacht met interne escalatie niet op volledige zekerheid.

## Veelvoorkomende fouten

- Een mogelijk incident als gewone gebruikersfout afdoen voordat privacy de impact heeft beoordeeld.
- In het ticket onnodig namen, medische gegevens, wachtwoorden of volledige exports opnemen.
- Bewijs of logs aanpassen voordat de incidentcoördinator de onderzoeksaanpak heeft bepaald.
- Extern melden of juist niet melden op basis van een eigen juridische interpretatie.

## Controle achteraf

Er is een beperkte en bruikbare tijdlijn, de privacy- en incidentverantwoordelijken zijn bereikt, blootstelling is waar mogelijk ingeperkt en er is een eigenaar voor resterende beoordeling en herstel.

---
id: github-actions-oidc-workload-authenticatie
title: GitHub Actions met OIDC aan externe cloudresources koppelen
category: automatisering
subcategory: CI/CD en identiteit
description: Vervang waar ondersteund een langlevend cloudgeheim in CI door federatieve OIDC-authenticatie met een beperkt workflowbereik.
kind: procedure
platform: GitHub Actions en externe identity provider
difficulty: gevorderd
tech: [GitHub Actions, OIDC, CI/CD]
tags: [GitHub Actions, OIDC, workload identity, secrets, federatie, CI/CD]
related: [ci-cd-github-actions-basis, powershell-secrets-credentials, gelekte-api-sleutel-incidentprocedure, serviceaccounts-eigenaarschap-levenscyclus]
status: official
source: GitHub Docs - OpenID Connect reference | https://docs.github.com/en/actions/reference/security/oidc | official | 2026-12-01
source: GitHub Docs - Configuring OpenID Connect in cloud providers | https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-cloud-providers | official | 2026-12-01
---
## Wat OIDC oplost

Een workflow kan via OpenID Connect een kortlevend token aanvragen en dat bij een externe identity provider uitwisselen voor toegang. Daarmee kan een langlevend cloudcredential uit GitHub Secrets worden vermeden. De externe provider moet de vertrouwensrelatie ondersteunen en beperkt configureren. Het token geeft op zichzelf geen cloudrechten; die worden door de ontvangende provider bepaald.

## Invoeren

1. **Inventariseer de huidige toegang.** Noteer repository, workflow, branch of deploymentomgeving, cloudaccount, gebruikte rechten en alle consumers van het bestaande geheim.
2. **Maak een trust policy aan bij de provider.** Beperk de vertrouwde issuer, audience en subject claims tot de bedoelde repository en context. Volg de providerhandleiding; claimnamen en policy-syntaxis verschillen per provider.
3. **Beperk workflowpermissions.** Geef `id-token: write` alleen aan de workflow of job die het token nodig heeft. Stel overige GitHub-tokenrechten zo beperkt mogelijk in voor die taak.
4. **Gebruik de ondersteunde exchange.** Volg de officiële actie of procedure van de cloudprovider om de OIDC-tokenuitwisseling uit te voeren. Neem het ruwe token niet op in logs of artifacts.
5. **Test in een niet-productieomgeving.** Controleer dat de bedoelde workflow toegang krijgt en een andere repository, branch of niet-toegestane context wordt geweigerd.
6. **Migreer en trek het oude geheim in.** Werk alle consumers bij, valideer de deployment en verwijder daarna het langlevende geheim en eventuele ongebruikte credentials.
7. **Monitor en documenteer.** Controleer provider-auditlogs en workflowruns; registreer eigenaar, trustvoorwaarden, gebruikte rechten en procedure voor intrekken.

## Beveiligingscontrole

Een workflow met `id-token: write` kan een token aanvragen, maar heeft daarmee niet automatisch schrijfrechten in cloudresources. Voorkom wel dat onbetrouwbare pull request-code of een te breed toegestane workflow de vertrouwde context kan misbruiken. Gebruik protected environments, goedkeuringsstappen en branchregels waar die passen bij het releasebeleid.

> [!LET OP] De claimwaarden en vertrouwde subject-indeling kunnen afhankelijk zijn van GitHub-configuratie en provider. Kopieer geen voorbeeldpolicy zonder die claims met de ontvangende provider te valideren.

## Veelvoorkomende fouten

- De trust policy alleen op organisatienaam baseren en alle repositories vertrouwen.
- `id-token: write` op een onnodig brede scope toekennen.
- Aannemen dat OIDC de cloudrol automatisch least-privilege maakt.
- Het oude statische geheim verwijderen voordat alle workflows zijn gemigreerd en getest.

## Controle achteraf

Alleen bedoelde workflowcontexten kunnen federeren, de provider kent minimale rechten toe, logs tonen de workloadidentiteit en oude langlevende credentials zijn ingetrokken.

---
id: ansible-check-diff-wijzigingen-valideren
title: Ansible-wijzigingen vooraf beoordelen met check- en diff-modus
category: automatisering
subcategory: Ansible
description: Gebruik Ansible check mode en diff mode als preflight om mogelijke configuratiewijzigingen te beoordelen en beperkingen expliciet te herkennen.
kind: procedure
platform: Ansible
difficulty: gemiddeld
tech: [Ansible, YAML, configuration management]
tags: [Ansible, check mode, diff mode, change management, preflight, idempotentie]
related: [ansible-concept-playbook, ansible-vault-geheimen-beheren, powershell-shouldprocess-wijzigingen-veilig-uitvoeren, git-basis-versiebeheer-scripts]
status: official
source: Ansible Community Documentation - Validating tasks: check mode and diff mode | https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html | official | 2026-12-01
---
## Doel en werking

Check mode simuleert een playbookrun voor modules die deze modus ondersteunen. Diff mode kan voor ondersteunde modules verschillen tonen. Dit helpt een wijziging te beoordelen, maar is geen volledige transactionele simulatie: modules kunnen check mode niet ondersteunen en conditionals op geregistreerde resultaten kunnen in de simulatie anders uitpakken.

## Preflight

Voer eerst de repository- en wijzigingsreview uit. Controleer inventory, variabelen, targetgroep en eventuele secrets. Begin zo klein mogelijk met de relevante host of groep:

```bash safe
ansible-playbook site.yml --check --diff --limit app-test-01
```

Beoordeel vervolgens:

1. **Welke hosts zijn geselecteerd?** Controleer `--limit`, inventorygroep en omgevingsvariabelen voordat je een normale run start.
2. **Welke taken rapporteren wijzigingen?** Vergelijk de diff met de bedoelde wijziging en controleer onverwachte configuratieverwijderingen, permissies of service-acties.
3. **Zijn taken overgeslagen of niet gesimuleerd?** Bekijk expliciet modules die geen check mode ondersteunen en conditionals die van geregistreerde resultaten afhangen.
4. **Bevat de uitvoer gevoelige gegevens?** Diff-uitvoer kan geheimen of configuratie-inhoud tonen. Beperk consoletoegang en gebruik taakinstellingen om gevoelige diffs waar passend uit te schakelen.
5. **Is een echte test nodig?** Voer de wijziging eerst uit op een representatieve testhost of in een geïsoleerde omgeving wanneer simulatie de gevolgen niet voldoende aantoont.

Als de review akkoord is, voer je de reguliere playbookrun uit via het wijzigingsproces en bewaak je resultaat en applicatiegedrag. Check mode vervangt geen back-up, goedkeuring, test of herstelplan.

## Aandachtspunten bij playbooks

- Houd taken idempotent en gebruik modules die de gewenste toestand beschrijven.
- Noteer taken met `check_mode: false`: die kunnen tijdens een check-run daadwerkelijk uitvoeren.
- Gebruik `diff: false` voor taken waarvan een diff gevoelige inhoud kan tonen.
- Leg bekende simulatiebeperkingen bij de playbook vast en test ze apart.

> [!WAARSCHUWING] Een check-run is niet automatisch veilig als een taak expliciet check mode uitschakelt of een module eigen bijwerkingen heeft. Review de playbookcode en modulegedocumentatie voordat je vertrouwt op de simulatie.

## Veelvoorkomende fouten

- Een lege diff lezen als bewijs dat niets verandert; niet-ondersteunde taken kunnen stil blijven.
- Een volledige productie-inventory simuleren terwijl een gerichte host volstaat.
- Diff-uitvoer met secrets delen in een ticket of CI-log.
- Een succesvolle check-run behandelen als bewijs dat de echte deployment gegarandeerd slaagt.

## Controle achteraf

De geselecteerde targets en verwachte wijzigingen zijn beoordeeld, simulatiebeperkingen en gevoelige diffs zijn behandeld en de echte run heeft aparte goedkeuring en monitoring.

---
id: bash-script-signalen-opruimen-trap
title: Bash-scripts gecontroleerd laten stoppen met signal traps
category: automatisering
subcategory: Bash
description: Ruim tijdelijke resources op en laat een Bash-script gecontroleerd reageren op onderbrekingen en beëindigingssignalen.
kind: script
platform: Linux en Unix-achtige shells met Bash
difficulty: gemiddeld
tech: [Bash, signalen, shell scripting]
tags: [Bash, trap, SIGINT, SIGTERM, cleanup, tijdelijke bestanden]
related: [bash-scriptbasis, bash-backup-cron, exitcodes-foutafhandeling, bash-functies-arrays-getopts]
status: official
source: GNU Bash Reference Manual - Signals | https://www.gnu.org/software/bash/manual/html_node/Signals.html | official | 2026-12-01
---
## Waarom signalen afhandelen

Een langlopend script kan worden onderbroken door de beheerder, een service-manager of een supervisor. Een `trap` kan een opruimfunctie uitvoeren wanneer Bash het ingestelde signaal afhandelt. Het is geen garantie dat cleanup altijd draait: een geforceerde beëindiging, hostcrash of stroomuitval kan het proces direct stoppen.

## Patroon voor tijdelijke resources

Gebruik een unieke tijdelijke map die door het script wordt beheerd. Verwijder alleen die map en controleer vóór de normale verwerking dat de verwachte variabele is gezet.

```bash danger
#!/usr/bin/env bash
set -euo pipefail

work_dir=""
cleanup() {
  if [[ -n "$work_dir" && -d "$work_dir" ]]; then
    rm -rf -- "$work_dir"
  fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

work_dir="$(mktemp -d)"
printf 'Werkmap: %s\n' "$work_dir"
# Verwerk bestanden binnen "$work_dir".
```

De code hierboven is een patroon, geen kant-en-klaar productiescript: vervang de verwerkingsstap en test cleanup met jouw shell, tijdelijke opslag en supervisor. `EXIT` voert cleanup uit bij normaal einde en bij veel shell-exits; `INT` en `TERM` zetten een herkenbare niet-nul exitstatus waarna de exit-trap kan opruimen.

## Ontwerpregels

1. **Maak cleanup veilig herhaalbaar.** Opruimen van een ontbrekende tijdelijke resource moet geen nieuwe schade veroorzaken.
2. **Beperk het doelpad.** Gebruik geen variabele met een leeg of ongecontroleerd pad voor destructieve verwijdering. De trap mag uitsluitend resources verwijderen die dit script zelf heeft gemaakt.
3. **Maak taken hervatbaar waar nodig.** Een trap kan een half afgemaakte externe wijziging niet automatisch terugdraaien. Gebruik checkpoints, tijdelijke output en een expliciet herstelplan.
4. **Behandel child-processen bewust.** Controleer hoe de supervisor en achtergrondprocessen op signalen reageren; het shellscript kan niet altijd afdwingen dat een child veilig stopt.
5. **Leg exitstatus vast.** Laat operators zien dat het proces onderbroken is en voorkom dat cleanup per ongeluk de oorspronkelijke foutstatus overschrijft.

## Testen

Test in een wegwerpomgeving: normale voltooiing, fout vóór en na het maken van de tijdelijke map, `Ctrl+C` en een gecontroleerde `TERM`-stop via de gekozen scheduler. Controleer dat alleen de verwachte tijdelijke map verdwijnt en dat het exitresultaat bruikbaar is voor monitoring.

> [!GEVAAR] `rm -rf` is destructief. Gebruik dit patroon alleen met een gecontroleerd script-eigen tijdelijk pad; voer geen cleanup uit op een gebruikersinvoer of een algemeen gedeelde directory.

## Veelvoorkomende fouten

- Alleen `EXIT` instellen en aannemen dat elke signaal- of hostfout netjes wordt afgehandeld.
- Cleanup uitvoeren vóórdat het tijdelijke pad is gevalideerd.
- Een actieve signal trap gebruiken die cleanup start maar het hoofdproces daarna laat doorgaan.
- Denken dat trap-afhandeling een databasewijziging of halfgeschreven extern bestand atomair terugdraait.

## Controle achteraf

Het script meldt een passende exitstatus, ruimt uitsluitend eigen tijdelijke resources op bij de geteste stoproutes en laat externe deelwijzigingen veilig detecteerbaar en herstelbaar achter.

---
id: api-paginering-beheerintegraties
title: API-paginering veilig en volledig verwerken in beheerscripts
category: automatisering
subcategory: API-integraties
description: Verwerk paginering van API-resultaten zonder records over te slaan, eindeloos door te vragen of gevoelige responsdata te loggen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [REST API, HTTP, JSON]
tags: [API, paginering, pagination, next link, rate limit, automatisering]
related: [powershell-rest-json, python-venv-pip-requests-json, http-statuscodes-rest, powershell-foutafhandeling-try-catch]
status: general
source: RFC 8288 - Web Linking | https://www.rfc-editor.org/rfc/rfc8288 | official | 2026-12-01
---
## Waarom paginering nodig is

Een API kan een grote verzameling verdelen over meerdere responses om omvang en verwerking te begrenzen. De vorm verschilt per API: een response kan een volgende URL, cursor, offset of een andere continuation-token bevatten. Gebruik de contractdocumentatie van de API; neem geen pagineringsformaat van een andere dienst over.

## Veilige verwerkingsaanpak

1. **Lees de API-documentatie.** Bepaal de pagina- of cursormethode, maximumomvang, volgorde, voorwaarden voor een volgende pagina, rate-limitbeleid en betekenis van een lege response.
2. **Start met beperkte omvang.** Gebruik een ondersteunde page size en haal eerst een kleine set op om schema, toegang en filtering te valideren.
3. **Volg de continuation-informatie.** Gebruik de door de API teruggegeven cursor of link als die de contractuele methode is. Bouw een volgende URL niet zelf op als de API daarvoor een token of opaque link teruggeeft.
4. **Voorkom onbedoelde hostwissel.** Als een next-link wordt gevolgd, controleer of die binnen het verwachte API-domein en protocol valt voordat je een credential meestuurt.
5. **Verwerk pagina's idempotent.** Gebruik een stabiele sleutel om dubbelen te detecteren. Schrijf checkpoints pas nadat een pagina duurzaam is verwerkt; zo kan een herstart veilig verdergaan.
6. **Respecteer fout- en limietgedrag.** Herhaal alleen tijdelijke fouten volgens de documentatie van de API. Pas begrensde backoff en een maximumaantal pogingen toe; voorkom een drukke retry-lus.
7. **Log voortgang zonder secrets.** Registreer tijd, pagina-aantal, aantallen verwerkte items en correlatie-ID's. Log geen access token of volledige response met persoonsgegevens.
8. **Controleer volledigheid.** Vergelijk geretourneerde totaalaantallen of checkpoints wanneer de API die aanbiedt en leg vast wanneer een run door een fout gedeeltelijk bleef.

## Ontwerp en herstel

Bewaar een resume-token alleen als de API documenteert dat die veilig en lang genoeg bruikbaar is. Beveilig checkpoints als de dataset gevoelig is. Houd rekening met wijzigingen tijdens het ophalen: pagina-offsets kunnen bij muterende datasets verschuiven. Kies waar beschikbaar een stabiele sortering, cursor of snapshotmethode en documenteer dat de uitkomst een momentopname of een best-effort extractie is.

> [!LET OP] HTTP Link-headers kunnen links voor relaties zoals `next` bevatten, maar niet iedere API gebruikt deze conventie. De API-specificatie blijft leidend.

## Veelvoorkomende fouten

- Slechts de eerste pagina verwerken zonder dat als gedeeltelijk resultaat te markeren.
- Zelf een cursor interpreteren of aanpassen die volgens de API opaque is.
- Het bearer-token automatisch doorsturen naar een host uit een onbeheerde response.
- Elke fout direct opnieuw proberen of een 429-respons negeren.
- Bij een herstart al verwerkte records dubbel aanmaken.

## Controle achteraf

De run heeft alle volgens de API beschikbare pagina's verwerkt, gecontroleerd hervatgedrag, begrensde retries, geen credentiallekkage en een expliciete volledigheidsstatus.

---
id: linux-inode-uitputting-diagnose
title: Linux-inode-uitputting herkennen en oplossen
category: linux
subcategory: Opslag en bestanden
description: Diagnoseer een Linux-filesystem waarop geen bestanden meer kunnen worden aangemaakt terwijl er volgens df nog vrije opslagruimte lijkt te zijn.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, filesystem, inodes]
tags: [inode, schijf vol, df, opslag, filesystem, kleine bestanden]
related: [linux-diagnosepad-disk-full, linux-schijfbeheer-lsblk-df-du, linux-mount-fstab, linux-zoeken-find-grep]
status: general
source: GNU Coreutils Manual - df invocation | https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html | official | 2026-12-01
---
## Symptoom

Een filesystem kan geen nieuwe bestanden maken wanneer de beschikbare inodevoorraad is uitgeput, ook als er nog bytes vrij zijn. Dit komt vaak voor bij zeer grote aantallen kleine bestanden. Controleer eerst of het probleem een specifiek gemount filesystem betreft.

## Diagnose

```bash safe
df -h
df -i
findmnt
```

1. Vergelijk `Use%` en `IUse%` in `df -h` en `df -i`. Een filesystem met inodegebruik op 100% en resterende blokruimte past bij inode-uitputting.
2. Gebruik `findmnt` om het mountpoint en type filesystem te identificeren; controleer dat je het juiste volume onderzoekt.
3. Zoek de bestandenverzamelingen die het probleem kunnen veroorzaken binnen de relevante directoryboom. Begin op een beperkte scope en houd rekening met mountgrenzen, rechten en de belasting van een volledige scan.
4. Identificeer eigenaar en functie van de bestanden via applicatie- en servicelogs. Ruim geen onbekende cache-, spool- of applicatiedata op zonder eigenaar en retentiebeleid.
5. Beoordeel of bestanden veilig volgens het applicatiebeleid kunnen worden verwijderd of gearchiveerd. Soms is een applicatie-eigen cleanup nodig om interne indexen en bestandsstatus consistent te houden.

## Herstel

Ruim alleen bevestigde, niet meer benodigde bestanden op of laat de applicatie-eigenaar retentie aanpassen. Als structureel meer capaciteit nodig is, beoordeel filesystemtype, opslagindeling, geplande groei en herstelplan met de Linux- en storage-eigenaar. De manier waarop inodecapaciteit wordt bepaald of uitgebreid verschilt per filesystem en configuratie; neem niet aan dat een volume-uitbreiding automatisch meer inodes oplevert.

Controleer na herstel opnieuw `df -i`, maak via de betrokken applicatie een gecontroleerde testbewerking en bewaak of inodegebruik opnieuw snel oploopt.

> [!WAARSCHUWING] Verwijder geen bestanden onder `/var`, mailspools, containers of applicatiedirectories op basis van alleen aantallen. Een verkeerde cleanup kan wachtrijen, databasebestanden of herstelbare incidentdata vernietigen.

## Veelvoorkomende fouten

- Alleen `df -h` controleren en daardoor inode-uitputting missen.
- Een volledige `find`-scan op een druk volumesysteem starten zonder impact te beoordelen.
- Logs of caches verwijderen zonder retentie-eigenaar of applicatieprocedure.
- Denken dat meer diskruimte automatisch het inodeprobleem oplost.

## Controle achteraf

Het getroffen mountpoint is vastgesteld, inodegebruik is gedaald of capaciteit is planmatig aangepast, de applicatie kan bestanden maken en de oorzaak van snelle groei heeft een eigenaar.

---
id: linux-mdadm-degraded-array-diagnose
title: Een gedegradeerde mdadm-software-RAID-array onderzoeken
category: linux
subcategory: Opslag en bestanden
description: Beoordeel een degraded Linux md RAID-array aan de hand van kernelmeldingen en mdadm-status voordat je herstelacties uitvoert.
kind: troubleshooting
platform: Linux met mdadm
difficulty: gevorderd
tech: [Linux, mdadm, software-RAID]
tags: [mdadm, RAID, degraded, opslag, schijfstoring, herstel]
related: [linux-mdadm-software-raid, linux-schijfbeheer-lsblk-df-du, linux-diagnosepad-disk-full, backup-testen-hersteltest-draaiboek]
status: general
source: Linux man-pages - mdadm(8) | https://man7.org/linux/man-pages/man8/mdadm.8.html | official | 2026-12-01
---
## Doel en risico

`degraded` betekent dat een array niet alle verwachte componenten gebruikt. Welke gegevens nog beschikbaar zijn, hangt af van RAID-niveau, aantal uitgevallen componenten, arraystatus en workload. RAID is geen back-up. Vermijd herstelcommando's totdat de array, leden, recente wijzigingen en back-upstatus zijn vastgesteld.

## Status verzamelen

```bash safe admin
cat /proc/mdstat
sudo mdadm --detail /dev/md0
lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINTS,UUID
sudo journalctl -k --since "2 hours ago"
```

Vervang `/dev/md0` door het werkelijk gevonden array-device. Controleer ook hardware- of hypervisor-events voor de onderliggende disks. Vergelijk serienummers en UUID's met de documentatie; `/dev/sdX`-namen kunnen na een reboot anders zijn.

## Beslispad

1. **Bevestig de array en RAID-layout.** Noteer level, actieve en ontbrekende devices, spare-status, event counters en eventuele recovery- of resync-activiteit.
2. **Bepaal de foutoorzaak.** Zoek I/O-errors, time-outs, controllerproblemen, kabel-/backplane-events of onverwacht verdwenen devices. Vervang niet blind een disk als het onderliggende probleem elders zit.
3. **Controleer de data en back-up.** Beoordeel leesbaarheid en applicatie-impact. Maak bij twijfel eerst een passende back-up of storagekopie volgens het goedgekeurde herstelplan.
4. **Selecteer het juiste vervangende device.** Verifieer model, capaciteit, serienummer en lege/geschikte status. Controleer dat het device niet een ander gemount volume bevat.
5. **Voer recovery volgens de lokale procedure uit.** Raadpleeg `mdadm(8)` en de distributiedocumentatie voor de exacte add/remove-actie en beperkingen van deze array. Monitor voortgang en kernelmeldingen.
6. **Valideer na herstel.** Bevestig dat de array weer de verwachte leden heeft, synchronisatie gereed is, filesystem en applicatie gezond zijn en monitoring geen nieuwe errors toont.

## Wanneer stoppen en escaleren

Stop bij meerdere missende componenten, onbekende RAID-layout, read errors tijdens rebuild, een tweede component die uitvalt of onduidelijke data-integriteit. Schakel storage- of incidentverantwoordelijken in en vermijd extra schrijfbelasting totdat risico en herstelstrategie zijn beoordeeld.

> [!GEVAAR] Een verkeerd toegevoegd device, force-assemble of verwijderactie kan gegevensverlies veroorzaken. Dit artikel geeft bewust geen generiek rebuild-commando: de juiste actie hangt af van de aangetroffen arraystatus en device-identiteit.

## Veelvoorkomende fouten

- `mdadm --assemble --force` gebruiken zonder deskundige analyse.
- Een device kiezen op basis van alleen de veranderlijke naam `/dev/sdX`.
- Een rebuild starten terwijl de oorzaak van de eerste fout nog actief is.
- Een gesynchroniseerde RAID-array beschouwen als bewijs dat back-ups herstelbaar zijn.

## Controle achteraf

Arraystatus, fysieke device-identiteit, herstelactie en eindcontrole zijn vastgelegd; de workload is functioneel getest en back-up- en monitoringstatus zijn bevestigd.

---
id: linux-sysctl-configuratie-veilig-wijzigen
title: Linux-kernelparameters met sysctl gecontroleerd wijzigen
category: linux
subcategory: Systeembeheer
description: Beoordeel, wijzig en verifieer runtime- en persistente sysctl-instellingen met een herstelbaar wijzigingsplan.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, sysctl, kernel]
tags: [sysctl, kernelparameter, configuratie, hardening, rollback]
related: [hardening-checklist-windows-linux, linux-systemctl-journalctl, linux-apparmor-selinux-basis, cis-benchmarks-security-baselines]
status: general
source: Linux kernel documentation - The sysctl interface | https://docs.kernel.org/admin-guide/sysctl/index.html | official | 2026-12-01
---
## Runtime en persistentie

`sysctl`-waarden beïnvloeden kernelgedrag. Een runtimewijziging kan verdwijnen bij herstart; persistente configuratie wordt afhankelijk van distributie en bootconfiguratie uit configuratiebestanden toegepast. De beschikbare sleutels en gevolgen hangen af van kernel, modules, distributie en workload. Neem geen waarde over uit een generieke hardeninglijst zonder de systeemeigenaar en applicatie-impact te toetsen.

## Wijzigingsprocedure

1. **Leg noodzaak en huidige toestand vast.** Noteer de exacte parameter, reden, hostgroep, eigenaar, verwachte verbetering en meetbare acceptatiecriteria.
2. **Controleer de kernel- en distributiedocumentatie.** Bevestig dat de sleutel op deze host bestaat en dat de voorgestelde waarde voor de bedoelde kernel/workload geldt.
3. **Meet de uitgangssituatie.** Leg relevante netwerk-, geheugen-, beveiligings- of applicatiestatistieken vast. Gebruik een representatieve testhost.
4. **Maak een beheerde configuratiewijziging.** Gebruik de configuratiebron van het team en voorkom conflicterende definities in meerdere bestanden. Maak een versieerbaar herstelplan.
5. **Pas eerst beperkt toe.** Runtimewijzigingen kunnen direct effect hebben; gebruik alleen het goedgekeurde beheerpad en bevestig dat je de bedoelde host bedient.
6. **Verifieer effect en regressies.** Meet dezelfde indicatoren, controleer kernel- en servicelogs en voer functionele tests uit.
7. **Maak persistent na akkoord.** Leg de definitieve instelling vast in de beheerde bron, documenteer volgorde en herstartvereisten en rol gefaseerd uit.
8. **Rol terug bij afwijking.** Herstel de vorige waarde via dezelfde beheerde route en controleer de service. Verwijder de nieuwe persistente configuratie zodat deze niet bij een volgende boot terugkeert.

## Beheerafspraken

Houd één bron van waarheid aan voor de betreffende sleutel. Noteer baseline, ingestelde waarde, wijzigingsdatum, ticket, eigenaar en distributie/kernelcontext. Een wijziging kan beveiligings- of netwerkgedrag beïnvloeden en hoort daarom bij change management, niet bij ad-hoc tuning.

> [!LET OP] De betekenis en aanbevolen waarden van veel sysctl-sleutels zijn contextafhankelijk. De kernelreferentie beschrijft interfaces, maar bepaalt niet welke waarde voor jouw workload of risicoprofiel juist is.

## Veelvoorkomende fouten

- Een instelling runtime wijzigen en vergeten de configuratiebron bij te werken.
- Dezelfde sleutel op verschillende plaatsen met conflicterende waarden definiëren.
- Veel parameters tegelijk aanpassen, waardoor oorzaak en effect niet meer te onderscheiden zijn.
- Een test op één kernelversie zonder controle naar andere hostgroepen kopiëren.

## Controle achteraf

De parameter bestaat en past bij de lokale kernel, de wijziging is reproduceerbaar en versioned, meetresultaten zijn vastgelegd en terugzetten is getest of duidelijk beschreven.

---
id: linux-systemd-journal-opslagbeheer
title: Opslaggebruik van systemd-journald controleren en begrenzen
category: linux
subcategory: Logging en monitoring
description: Onderzoek de opslag van het systemd-journal en plan retentiebeheer zonder logs te verwijderen die voor incidentonderzoek of compliance nodig zijn.
kind: procedure
platform: Linux met systemd-journald
difficulty: gemiddeld
tech: [Linux, systemd-journald, logging]
tags: [journalctl, journald, logretentie, opslag, logging]
related: [linux-systemctl-journalctl, linux-troubleshooting-logs, linux-diagnosepad-disk-full, logbeheer-siem-concept]
status: general
source: systemd manual - journald.conf | https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html | official | 2026-12-01
source: systemd manual - journalctl | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | official | 2026-12-01
---
## Eerst onderzoeken

Het journal kan persistent of vluchtig worden opgeslagen, afhankelijk van configuratie en beschikbare directory's. De juiste retentie wordt bepaald door opslagcapaciteit, operationele behoefte, incidentonderzoek en bewaarbeleid. Verwijder niet direct logs om een volle schijf te verhelpen.

```bash safe
journalctl --disk-usage
journalctl --list-boots
df -h
```

Controleer of de volumegroei werkelijk door journalbestanden komt, welke boots en perioden beschikbaar zijn en of logs elders worden doorgestuurd. Vergelijk met vereiste retentie en onderzoek open incidenten voordat opschoning wordt overwogen.

## Retentie structureel beheren

1. **Bepaal bewaardoel en eigenaar.** Laat security, systeembeheer en eventuele compliance-eigenaar de vereiste beschikbaarheid en centrale archivering bevestigen.
2. **Controleer de effectieve configuratie.** Bekijk `journald.conf` en eventuele drop-ins volgens de lokale systemd-documentatie. Noteer de huidige instellingen voordat je ze wijzigt.
3. **Kies limieten passend bij het volume.** Configureer alleen gedocumenteerde journalopties nadat opslagcapaciteit, compressie, rate limiting en gewenste retentie zijn beoordeeld.
4. **Pas via change management toe.** Gebruik de beheerroute van de distributie en controleer de dienststatus en logs na een configuratiewijziging.
5. **Bewaar urgente gegevens eerst.** Exporteer of stuur relevante logs via de goedgekeurde centrale loggingprocedure voordat je handmatig journalbestanden verwijdert.
6. **Verifieer retentie en vrije ruimte.** Meet na de wijziging opnieuw journalgebruik en volumegebruik; controleer ook of benodigde historische logs nog beschikbaar zijn.

Handmatige vacuümopties van `journalctl` verwijderen journaldata op basis van een criterium. Gebruik ze alleen na expliciete retentiecontrole, met een gecontroleerd doel en bevoegdheid. Leg vast welke periode of opslaglimiet is toegepast.

> [!WAARSCHUWING] Opschoning kan logs verwijderen die nodig zijn voor securityonderzoek of herstel. Volg bewaarbeleid en stel relevante logs veilig voordat je journaldata opruimt.

## Veelvoorkomende fouten

- Journalgebruik gelijkstellen aan al het loggebruik op het systeem.
- Retentie verlagen om ruimte vrij te maken zonder onderzoek naar abnormale loggroei.
- Ervan uitgaan dat centrale forwarding succesvol is zonder ontvangst en volledigheid te controleren.
- `journalctl --vacuum-*` uitvoeren zonder vooraf periode, retentie en impact vast te stellen.

## Controle achteraf

De oorzaak van opslaggroei is vastgesteld, retentie sluit aan bij beleid, configuratie staat in beheer en zowel lokale opslag als centrale logontvangst zijn gecontroleerd.

---
id: sql-server-agent-jobs-foutdiagnose
title: SQL Server Agent-jobs controleren en fouten diagnosticeren
category: applicaties-databases
subcategory: SQL Server
description: Gebruik jobactiviteit en jobhistorie om een mislukte of achterlopende SQL Server Agent-job te onderzoeken en veilig naar eigenaar of beheerder te escaleren.
kind: troubleshooting
platform: Microsoft SQL Server
difficulty: gemiddeld
tech: [SQL Server, SQL Server Agent, msdb]
tags: [SQL Server Agent, job, job history, scheduler, foutdiagnose, msdb]
related: [sqlcmd-sql-server-beheer, sql-backup-restore, sql-server-transactielog-backup-pitr, applicatie-logs-onderhoud-updates]
status: official
source: Microsoft Learn - View the SQL Server Agent job history | https://learn.microsoft.com/en-us/ssms/agent/view-the-job-history | official | 2026-12-01
source: Microsoft Learn - Monitor Job Activity | https://learn.microsoft.com/en-us/ssms/agent/monitor-job-activity | official | 2026-12-01
---
## Doel

SQL Server Agent voert geplande jobs en stappen uit. Een jobstatus laat zien of een run slaagde, faalde, opnieuw probeerde of nog loopt; de eerste bruikbare foutmelding in de historie is vaak een goed startpunt. Controleer wel de complete run en de omgeving voordat je opnieuw start.

## Diagnose in SQL Server Management Studio

1. Controleer of SQL Server Agent actief is en of de verwachte job bestaat en ingeschakeld is.
2. Open **Job Activity Monitor** om huidige activiteit, laatste run en volgende geplande uitvoering te bekijken.
3. Open de jobhistorie en noteer starttijd, duur, eindstatus, mislukte stap, bericht en retry-informatie.
4. Open de jobdefinitie read-only en controleer volgorde, subsysteem, proxy of credential, databasecontext, schemawijzigingen en outputbestemming.
5. Vergelijk de eerste fout met SQL Server- en Agent-logs, afhankelijkheden, opslag, netwerk en eventuele wijzigingen rond het incident.
6. Vraag de job- of applicatie-eigenaar of de taak veilig opnieuw uitvoerbaar is. Een retry kan duplicaten, dubbele exports of gedeeltelijke gegevensverwerking veroorzaken.
7. Na een goedgekeurde correctie: voer een beperkte gecontroleerde run uit, bewaak iedere stap en bevestig het functionele resultaat buiten de jobstatus om.

De jobhistorie kan ook met de door Microsoft gedocumenteerde stored procedure worden bekeken:

```sql safe
USE msdb;
GO
EXECUTE dbo.sp_help_jobhistory @job_name = N'NightlyBackups';
GO
```

Vervang de voorbeeldnaam door de exacte job. De query leest historie; wijzig de jobdefinitie of start een productiejob niet als diagnose zonder change-goedkeuring.

## Terugkerende fouten

- **Credential- of proxyfout:** bevestig eigenaar, proxytoewijzing en benodigde toegang. Plaats geen geheim in de jobstaptekst.
- **Bestandspad of share niet beschikbaar:** controleer vanuit de context van het Agent-serviceaccount; een interactieve beheerderssessie heeft mogelijk andere toegang.
- **Stap faalt, jobmelding is vaag:** inspecteer stapdetails en de logging die de job zelf configureert.
- **Job loopt langer dan normaal:** vergelijk met historie en bepaal of de job wacht, blokkeert of nog werk uitvoert voordat je stopt.

> [!WAARSCHUWING] Een job handmatig opnieuw starten of beëindigen kan gedeeltelijke wijzigingen achterlaten. Bevestig eerst idempotentie, huidige activiteit, eigenaar en herstelroute.

## Controle achteraf

De foutstap en oorzaak zijn vastgesteld, een herstart was goedgekeurd, de run is functioneel gevalideerd en de jobeigenaar heeft eventuele terugkerende oorzaak opgevolgd.

---
id: postgresql-replicatielag-monitoren
title: PostgreSQL-replicatievertraging beoordelen met pg_stat_replication
category: applicaties-databases
subcategory: PostgreSQL
description: Beoordeel op een primaire PostgreSQL-server de verbinding en WAL-voortgang van direct aangesloten standbyservers zonder lagwaarden verkeerd te interpreteren.
kind: troubleshooting
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, streaming replication, pg_stat_replication]
tags: [PostgreSQL, replicatie, replication lag, standby, WAL, monitoring]
related: [database-replicatie-ha-concept, postgresql-psql-basis, postgresql-back-up-pg-dump-restore, postgresql-blokkerende-sessies-diagnose]
status: official
source: PostgreSQL Documentation - The Cumulative Statistics System | https://www.postgresql.org/docs/current/monitoring-stats.html | official | 2026-12-01
source: PostgreSQL Documentation - Functions for Administration | https://www.postgresql.org/docs/current/functions-admin.html | official | 2026-12-01
---
## Wat de primaire server toont

`pg_stat_replication` bevat informatie per WAL-senderproces voor direct aangesloten standbyservers. Een downstream standby achter een cascade staat niet noodzakelijk als directe client op de primaire server. Een ontbrekende rij bewijst daarom niet zelfstandig dat de hele replicatietopologie uitgevallen is.

## Status opvragen

Voer op de primaire server een read-only inspectie uit met een rol die de relevante statistieken mag zien:

```sql safe
SELECT application_name, client_addr, state, sync_state,
       sent_lsn, write_lsn, flush_lsn, replay_lsn,
       write_lag, flush_lag, replay_lag
FROM pg_stat_replication
ORDER BY application_name;
```

Vergelijk over tijd:

- of de verwachte standbyverbinding bestaat en `state` stabiel is;
- of verzonden, geschreven, geflushte en afgespeelde WAL-posities voortgang tonen;
- of de configuratie synchroon of asynchroon repliceren verwacht;
- of de applicatie kritieke reads op een replica uitvoert en welke vertraging zij kan verdragen.

Lagvelden zijn gemeten tijdsintervallen voor recente WAL-voortgang, geen voorspelling van de totale inhaaltijd. Op een idle systeem kunnen lagwaarden `NULL` worden nadat een standby volledig is bijgewerkt. Een monitor moet dit onderscheid maken tussen ontbrekende meetwaarde en actuele achterstand.

## Diagnosepad

1. Bevestig primaire host, standby-identiteit en tijdstip van de meting.
2. Controleer of replicatieverbindingen actief zijn en vergelijk herhaalde metingen in plaats van één momentopname.
3. Onderzoek primaire workload, netwerkconnectiviteit, standbybelasting, storage-I/O en serverlogs aan beide kanten.
4. Beoordeel of WAL-retentie of replication slots ruimte vasthouden; controleer eerst retentiebeleid en gevolgen voordat een slot wordt aangepast of verwijderd.
5. Koppel lag aan gebruikersimpact en RPO-eisen. Escaleer voordat je failover, slotverwijdering of configuratiewijziging uitvoert.
6. Na herstel: controleer dat WAL replay voortgaat, de achterstand afneemt en applicatiegedrag binnen afgesproken grenzen valt.

> [!WAARSCHUWING] Verwijder geen replication slot en forceer geen failover alleen om een laggrafiek te corrigeren. Dit kan herstelbaarheid of beschikbaarheid beïnvloeden.

## Veelvoorkomende fouten

- Een recente niet-nul-lagmeting als gegarandeerde catch-upduur behandelen.
- `NULL` in een idle omgeving als replicatiefout interpreteren.
- Alleen de primaire server bekijken bij een cascade- of standbyprobleem.
- Positieverschillen vergelijken zonder rekening te houden met workloads en meettijdstippen.

## Controle achteraf

De gemeten server en standby zijn geïdentificeerd, voortgang is over meerdere meetmomenten beoordeeld, impact en retentie zijn gecontroleerd en de lagtrend voldoet weer aan de vastgestelde operationele eis.

---
id: sql-server-tempdb-capaciteit-diagnose
title: SQL Server tempdb-capaciteit en groeiproblemen onderzoeken
category: applicaties-databases
subcategory: SQL Server
description: Onderzoek ruimte- en groeiproblemen in tempdb aan de hand van bestandsconfiguratie, workload en foutmomenten voordat je capaciteit wijzigt.
kind: troubleshooting
platform: Microsoft SQL Server
difficulty: gevorderd
tech: [SQL Server, tempdb, T-SQL]
tags: [SQL Server, tempdb, capaciteit, autogrowth, versieopslag, troubleshooting]
related: [sql-explain-query-performance, sql-server-dbcc-checkdb-integriteitscontrole, sql-server-transactielog-backup-pitr, sqlcmd-sql-server-beheer]
status: official
source: Microsoft Learn - tempdb database | https://learn.microsoft.com/en-us/sql/relational-databases/databases/tempdb-database?view=sql-server-ver17 | official | 2026-12-01
---
## Rol van tempdb

SQL Server gebruikt `tempdb` voor onder meer tijdelijke objecten, interne werkruimte en row versioning. Een vol bestand of snelle groei kan query's en applicaties verstoren. De precieze oorzaak kan een grote workload, langlopende transactie, spill, versieopslag of onvoldoende bestandsruimte zijn; vergroot niet blind de database.

## Onderzoek

1. **Leg impact en tijd vast.** Noteer foutmelding, database-engine- en applicatieversie, piektijd, getroffen queries en of het probleem incidenteel of terugkerend is.
2. **Controleer bestandsruimte en groei.** Bekijk in SSMS de tempdb-bestanden, huidige grootte, groeistap en beschikbare schijfruimte. Vergelijk met eerdere waarden en workloadpatronen.
3. **Onderzoek gebruikte ruimte.** Gebruik de SQL Server-documentatie voor DMV's die ruimtegebruik door user objects, internal objects en version store onderscheiden. Controleer of een langlopende transactie versieopruiming belemmert.
4. **Zoek samenhangende workload.** Bekijk queryplannen, sorteringen, hash-operaties, tijdelijke tabellen, gelijktijdigheid en wijzigingen rond het tijdstip. Gebruik querydiagnostiek passend bij de productiebelasting.
5. **Controleer storage en configuratie.** Bevestig volume, vrije ruimte, latency en groeigedrag. Beoordeel of meerdere bestanden, initiële omvang en groei-instellingen aansluiten op de workload en lokale Microsoft-richtlijnen.
6. **Plan een beperkte wijziging.** Bepaal effect, onderhoudsvenster en terugzetroute met DBA en storage-eigenaar. Wijzig geen bestandsconfiguratie of locatie zonder gecontroleerde procedure.
7. **Valideer na aanpassing.** Monitor ruimteverbruik, autogrowth-events, querylatentie en de oorspronkelijke fout onder representatieve belasting.

## Interpretatie

Een grote `tempdb` is niet op zichzelf een fout: bestanden kunnen na gebruik hun toegewezen grootte behouden. Zoek naar aanhoudende groei, volume-uitputting of workloadimpact. De oplossing kan queryaanpassing, transactieduur verkorten, storagecapaciteit, configuratie of monitoring zijn; stem die af op het aangetoonde patroon.

> [!LET OP] Informatie over tempdb-ruimte moet in context van de SQL Server-versie en workload worden gelezen. Voer geen generieke bestands- of groeiaanpassing uit zonder de actuele Microsoft-documentatie en lokale change-review.

## Veelvoorkomende fouten

- De database verkleinen om tijdelijk vrije ruimte terug te winnen zonder oorzaakonderzoek.
- `tempdb`-bestanden toevoegen of groeistappen aanpassen op basis van een vaste internetregel.
- Een momentopname van gebruik verwarren met een structurele workloadpiek.
- Alleen tempdb monitoren en langlopende transacties of queryplannen negeren.

## Controle achteraf

De bron van ruimtegebruik is aan een workload of capaciteit gekoppeld, de gekozen maatregel is change-goedgekeurd en ruimte, latency en applicatiegedrag zijn onder belasting opnieuw beoordeeld.

---
id: database-connection-pool-uitputting-diagnose
title: Uitputting van databaseconnectie-pools diagnosticeren
category: applicaties-databases
subcategory: Applicatie- en databaseverbindingen
description: Onderscheid pooluitputting in de applicatie van databaseconnectielimieten, trage queries en netwerkproblemen en verzamel gericht bewijs.
kind: troubleshooting
platform: Applicatie- en databaseplatformonafhankelijk
difficulty: gevorderd
tech: [database, connection pool, applicatiebeheer]
tags: [connection pool, connection timeout, databaseverbinding, pool exhaustion, capaciteit]
related: [odbc-jdbc-connection-strings-beheer, postgresql-blokkerende-sessies-diagnose, sql-explain-query-performance, applicatie-logs-onderhoud-updates]
status: general
source: Microsoft Learn - SQL Server connection pooling (ADO.NET) | https://learn.microsoft.com/en-us/dotnet/framework/data/adonet/sql-server-connection-pooling | official | 2026-12-01
---
## Symptoom en onderscheid

Een applicatie kan geen nieuwe databasebewerking uitvoeren wanneer beschikbare connecties in een pool bezet blijven of wanneer de database haar connectielimiet bereikt. Een timeout kan ook door netwerkproblemen, trage queries, lock-waits, authenticatie of een verkeerde connection string komen. De pool is een applicatiefunctie; namen, metrics en resetgedrag zijn afhankelijk van driver en runtime.

## Bewijs verzamelen

1. **Leg de foutcontext vast.** Verzamel tijd, service-instance, runtime/driver, fouttekst, request-ID en omvang van getroffen requests. Verwijder wachtwoorden en tokens uit logs.
2. **Bekijk applicatiemetrics.** Controleer actieve, vrije en wachtende connecties, wachttijd, acquire-timeout, openings-/sluittempo en thread- of workerbezetting, indien de driver deze metrics aanbiedt.
3. **Vergelijk databaseperspectief.** Controleer het aantal sessies, gebruikers, applicatienamen, transactieduur, lock-waits en serverlimieten. Let op dat de database mogelijk alleen bestaande sessies toont terwijl applicatieverzoeken in de poolwachtrij staan.
4. **Controleer connectiebeheer in code.** Bevestig dat connecties en readers in alle foutpaden worden gesloten of teruggegeven. Zoek naar langlevende transacties, streams die openblijven en werk dat tijdens een connectie andere services afwacht.
5. **Beoordeel query- en netwerkgedrag.** Correlleer met querylatentie, blokkades, databasebelasting, netwerkfouten en deploymentmomenten.
6. **Kies een maatregel op bewijs.** Herstel connectielekken of onnodig lange transacties vóór het verhogen van poollimiet. Vergroot de pool alleen na capaciteitsreview; iedere app-instance kan extra databaseverbindingen openen.
7. **Herstart alleen doelgericht.** Een app-herstart kan poolwachters tijdelijk opruimen, maar herstelt geen connectielek en kan gelijktijdige reconnects veroorzaken. Gebruik het service-herstelplan en bewaak de databasebelasting.

## Preventie

Meet poolgebruik en databaseverbindingen gezamenlijk. Stel limieten, timeouts en querylatentie in op basis van runtime- en databasecapaciteit. Houd transacties kort, sluit resources deterministisch en test piekbelasting. Beoordeel bij horizontale schaal ook de som van pools over alle gelijktijdige applicatie-instances.

> [!LET OP] Connection-pooling is driver- en platformafhankelijk. De aangehaalde ADO.NET-documentatie beschrijft SQL Server/.NET-gedrag; pas die details niet automatisch toe op JDBC, ODBC of andere clients.

## Veelvoorkomende fouten

- De poollimiet verhogen zonder te controleren hoeveel verbindingen alle app-instances samen kunnen openen.
- Een database herstarten terwijl de fout in applicatiecode of netwerk zit.
- `sleep`-achtige wachttijden, open transacties of querylatentie niet meenemen in het onderzoek.
- Wachtwoorden uit connection strings opnemen in logs of tickets.

## Controle achteraf

Poolwachttijd en timeoutfrequentie zijn gedaald, applicatie- en databasesessies passen binnen capaciteit, resources worden vrijgegeven en gedrag blijft stabiel onder representatieve piekbelasting.

---
id: security-uitzondering-risicoacceptatie
title: Een tijdelijke security-uitzondering beoordelen en laten verlopen
category: security
subcategory: Risicobeheer
description: Beoordeel een afwijking van een beveiligingsmaatregel met een eigenaar, onderbouwd restrisico, compenserende controles en een einddatum.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [risicobeheer, security governance, change management]
tags: [security-uitzondering, risicoacceptatie, restrisico, compenserende controle, einddatum]
related: [cis-benchmarks-security-baselines, patchmanagement-procedure, kwetsbaarhedenbevindingen-opvolgen, hardening-checklist-windows-linux]
status: general
source: NIST - The Cybersecurity Framework (CSF) 2.0 | https://www.nist.gov/publications/nist-cybersecurity-framework-csf-20 | official | 2026-12-01
---
## Wanneer dit proces nodig is

Een security-uitzondering is een gedocumenteerde, tijdelijke afwijking van een goedgekeurde beveiligingsmaatregel. Gebruik deze route wanneer een technische of operationele beperking een maatregel tijdelijk onmogelijk maakt. Een uitzondering is geen stilzwijgende toestemming om beleid permanent te negeren.

## Aanvraag en beoordeling

1. **Beschrijf de afwijking precies.** Noteer systeem, controle of vereiste, huidige en gewenste toestand, aanleiding en waarom naleving nu niet haalbaar is.
2. **Bepaal scope en blootstelling.** Identificeer gegevens, gebruikers, netwerkgrenzen, afhankelijkheden en andere systemen die geraakt worden. Maak onzekerheden zichtbaar.
3. **Beoordeel risico en impact.** Laat systeemeigenaar en securityfunctie de dreiging, kans, impact en mogelijke bedrijfsgevolgen bespreken volgens het organisatiebrede risicoproces.
4. **Kies compenserende maatregelen.** Beschrijf concrete controles die de blootstelling beperken, wie ze beheert en hoe werking wordt gecontroleerd. Een maatregel zonder eigenaar of bewijs is niet aantoonbaar.
5. **Leg besluitbevoegdheid vast.** Laat de aangewezen risicobevoegde persoon de resterende risico's accepteren of afwijzen. De aanvrager kan niet automatisch zijn eigen risicoacceptatie goedkeuren.
6. **Stel einddatum en herstelplan vast.** Geef de uitzondering een einddatum, herbeoordelingsmoment, herstelactie, eigenaar en escalatie als herstel vertraging oploopt.
7. **Registreer en monitor.** Bewaar besluit, scope, controles, bewijs, eigenaar en reviewdatum in de goedgekeurde registratie. Koppel waar mogelijk alerts of compensating-controlresultaten.

## Review en sluiting

Herbeoordeel bij wijziging van systeem, dreiging, gegevens, controle of eigenaar, en vóór de einddatum. Sluit de uitzondering zodra de maatregel is hersteld: verifieer de gewenste configuratie, verwijder tijdelijke compensaties die niet langer nodig zijn en bewaar het besluit volgens beleid. Als naleving blijvend onmogelijk blijkt, behandel dit als een formele beleids- of architectuurwijziging met passende governance.

> [!WAARSCHUWING] Een risicobeoordeling is geen vrijstelling van wettelijke, contractuele of sectorale eisen. Escaleer zulke verplichtingen naar de bevoegde compliance- of juridische functie voordat een uitzondering wordt goedgekeurd.

## Veelvoorkomende fouten

- Een uitzondering zonder vervaldatum laten bestaan.
- Alleen de technische reden opschrijven, zonder impact of compensatiemaatregel.
- Een afwijking als geaccepteerd beschouwen omdat niemand bezwaar maakte.
- Een uitzondering verlenen voor een hele omgeving terwijl slechts één systeem de beperking heeft.

## Controle achteraf

De uitzondering is begrensd, door de juiste risicobevoegde persoon besloten, voorzien van werkende compensatiemaatregelen en eigenaar, en wordt vóór de vervaldatum hersteld of opnieuw beoordeeld.

---
id: tijdelijke-verhoogde-rechten-goedkeuren
title: Tijdelijke verhoogde rechten aanvragen, bewaken en intrekken
category: security
subcategory: Identiteit en toegang
description: Organiseer tijdelijke privilegeverhoging met beperkte scope, expliciete reden, goedkeuring, logging en controle op tijdige afloop.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [PAM, IAM, privileged access]
tags: [privileged access, tijdelijke rechten, JIT, goedkeuring, least privilege, audit]
related: [cia-triad-least-privilege, entra-emergency-access-accounts, serviceaccounts-eigenaarschap-levenscyclus, entra-enterprise-app-permissies-beoordelen]
status: general
source: NIST SP 800-53 Rev. 5 - Least Privilege (AC-6) | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | official | 2026-12-01
source: Microsoft Learn - Plan a Privileged Identity Management deployment | https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-deployment-plan | official | 2026-12-01
---
## Doel

Dagelijkse accounts horen niet permanent over meer rechten te beschikken dan hun taak vereist. Tijdelijke verhoging laat een bevoegde medewerker de nodige taak uitvoeren en beperkt de periode waarin die extra rechten actief zijn. Platformen verschillen; dit proces geldt ook wanneer de tijdelijke toekenning handmatig wordt beheerd.

## Aanvraag en uitvoering

1. **Vraag een concrete taak aan.** Leg systeem, rol of privilege, reden, ticket of change, verwachte duur en impact vast.
2. **Beperk rechten en scope.** Kies de kleinste rol, resource, omgeving en tijdsduur die de taak nodig heeft. Gebruik een afzonderlijk beheerdersaccount waar het beleid dat vereist.
3. **Laat onafhankelijk beoordelen.** Een bevoegde approver controleert doel, scope, tijdsduur, eigenaar en changegoedkeuring. Noodtoegang volgt de aparte emergency-procedure.
4. **Activeer via het goedgekeurde pad.** Gebruik het platform voor tijdelijke activering of een gecontroleerde handmatige toekenning. Voldoe aan vereiste sterke verificatie en leg activatie vast.
5. **Voer alleen de beschreven taak uit.** Houd acties binnen scope. Registreer relevante wijzigingen en bewaar uitvoer volgens het change- en auditbeleid.
6. **Bevestig afloop.** Laat tijdelijke rechten automatisch verlopen waar ondersteund. Controleer expliciet dat de rol, groepslidmaatschap of alternatieve toekenning daadwerkelijk is verwijderd.
7. **Review bij afwijking.** Onderzoek onverwachte activatie, mislukte afloop of afwijkende beheeracties; verleng niet stilzwijgend.

## Periodieke controle

Controleer permanente privilege-assignments, eligible accounts, approvers en auditregistraties op een vast schema. Bevestig dat langdurige of terugkerende aanvragen geen structureel permanent privilege verhullen. Verwijder verouderde toekenningen via change management en valideer dat essentiële beheertaken nog een gecontroleerde route hebben.

> [!LET OP] Just-in-time-functionaliteit en auditvelden verschillen per platform. De aangehaalde Microsoft-documentatie beschrijft Entra PIM; gebruik de lokale platformhandleiding voor instelling en exacte bewijsvelden.

## Veelvoorkomende fouten

- Een brede administratorrol aanvragen voor een taak die met een smallere rol kan.
- Dezelfde persoon zowel aanvraag als risicovolle goedkeuring laten uitvoeren zonder compenserende controle.
- Verlopen rechten niet controleren omdat de aanvraag een eindtijd vermeldde.
- Een mislukte activatie oplossen door een permanente rol toe te kennen.

## Controle achteraf

De taak is aantoonbaar goedgekeurd, privileges waren beperkt en tijdelijk, acties zijn traceerbaar en de toegang is na afloop ingetrokken of expliciet opnieuw beoordeeld.
