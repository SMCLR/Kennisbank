---
id: mfa-authenticator-herstel-identiteitscontrole
title: MFA-authenticators veilig vervangen na verlies of diefstal
category: security
subcategory: Identiteit en toegang
description: Herstel toegang na verlies van een MFA-factor met identiteitscontrole, intrekking van de oude factor, notificatie en registratie.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [MFA, identity proofing, account recovery]
tags: [MFA, authenticator, recovery, account recovery, helpdesk, identiteitscontrole]
related: [mfa-authenticatie, gecompromitteerd-account-afhandelen, entra-emergency-access-accounts, privacyincident-eerste-triage-escalatie]
status: general
source: NIST SP 800-63B-4 - Digital Identity Guidelines: Authentication and Authenticator Management | https://pages.nist.gov/800-63-4/sp800-63b.html | official | 2026-12-01
---
## Doel

Verlies van een telefoon, security key of andere MFA-authenticator kan een legitieme gebruiker buitensluiten en tegelijk een fraudeaanval mogelijk maken. Behandel herstel als een gevoelige identiteits- en toegangsactie; een inkomend telefoontje, bekend e-mailadres of ticket alleen bewijst niet dat de aanvrager de accounteigenaar is.

## Herstelprocedure

1. **Leg verzoek en context vast.** Noteer account, aanvrager, verloren of vervangen factor, tijdstip, apparaat en eventuele aanwijzingen voor diefstal of accountmisbruik. Vraag niet om herstelcodes of volledige geheime waarden.
2. **Volg de goedgekeurde identiteitscontrole.** Gebruik de vooraf vastgestelde herstelmethode voor het assurance- en risiconiveau van het account. Laat een beheerder niet zelf een alternatieve, minder sterke methode verzinnen.
3. **Beoordeel risicosignalen.** Controleer recente accountwijzigingen, ongebruikelijke loginmeldingen en contactgegevenswijzigingen. Bij twijfel of vermoedelijke accountovername: stop standaardherstel en escaleer naar incidentrespons.
4. **Trek de verloren factor in.** Verwijder of deactiveer de oude authenticator via de identiteitsdienst. Controleer ook actieve sessies, herstelcodes, trusted devices of andere factoren volgens het lokale proces.
5. **Bind de vervanger gecontroleerd.** Laat de gebruiker de nieuwe factor inschrijven via de officiële workflow en bevestig dat deze werkt. Deel geen eenmalige codes via onbeveiligde kanalen.
6. **Waarschuw accounteigenaar.** Gebruik een reeds geverifieerd contactkanaal om herstel en factorwijziging te melden, zodat fraude snel kan worden herkend.
7. **Registreer het besluit.** Noteer verificatiemethode, uitvoerder, goedkeuring, ingetrokken en nieuwe factor en eventuele incidentescalatie; bewaar geen factorsecret zelf.

## Beheerafspraken

Houd herstelroutes, bevoegdheden en escalatiecontacten actueel. Test procedures met helpdeskmedewerkers en behandel bevoorrechte accounts volgens een strengere aparte route. Noodaccounts zijn geen vervanging voor reguliere MFA-herstelprocedures.

> [!WAARSCHUWING] Een frauduleuze factorreset kan een aanvaller blijvende toegang geven. Omzeil identiteitscontrole niet om een ticket snel af te sluiten; escaleer bij inconsistenties.

## Veelvoorkomende fouten

- Een managerverzoek of e-mail vanaf het account dat wordt hersteld als voldoende bewijs accepteren.
- De oude factor laten bestaan nadat een vervanger is toegevoegd.
- Herstelcodes opvragen of in het ticket kopiëren.
- Verdachte loginactiviteit behandelen als een gewone telefoonwissel.

## Controle achteraf

De gebruiker is via de goedgekeurde methode geverifieerd, de oude factor en relevante sessies zijn beoordeeld, de nieuwe factor werkt en de accounteigenaar heeft een notificatie ontvangen.

---
id: tls-certificaatverlenging-levenscyclus
title: TLS-certificaten op tijd vernieuwen en na uitgifte valideren
category: security
subcategory: PKI en certificaten
description: Beheer eigenaarschap, geldigheidscontrole, verlenging, deployment en verificatie van TLS-certificaten voor diensten.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [TLS, PKI, certificaatbeheer]
tags: [TLS, certificaat, verlenging, expiry, SAN, private key, monitoring]
related: [pki-certificaten-uitleg, tls-certificaten-openssl, linux-reverse-proxy-nginx-certbot, security-uitzondering-risicoacceptatie]
status: general
source: Let's Encrypt Documentation - Renewing certificates | https://letsencrypt.org/docs/renewal/ | official | 2026-12-01
---
## Inventaris en eigenaarschap

Registreer voor elk certificaat de dienst, DNS-namen, issuer of interne CA, eigenaar, plaats waar het wordt gebruikt, verantwoordelijke voor de private key, verlengmethode en geldigheidsgrens. Een certificaat kan op meerdere endpoints of load balancers zijn geïnstalleerd; inventariseer de volledige gebruiksketen.

## Verlengingscyclus

1. **Monitor vervaldatum en uitgiftefouten.** Meldingen moeten tijd laten voor herstel en escalatie, niet pas afgaan op de laatste dag.
2. **Bevestig aanvraag en namen.** Controleer SAN/DNS-namen, dienstscope, account/CA, keybeleid en autorisatie voordat een verlenging wordt gestart.
3. **Gebruik de vastgestelde CA-workflow.** Volg documentatie en changebeheer voor publieke ACME-certificaten of interne PKI. Bewaar private keys uitsluitend volgens het goedgekeurde sleutelbeheerproces.
4. **Valideer het nieuwe certificaat.** Controleer subject/SAN, geldigheidsperiode, chain, usage/EKU en handtekening volgens de CA- en dienstvereisten.
5. **Deploy gecontroleerd.** Installeer op alle endpoints, reload/restart alleen volgens de dienstprocedure en bewaak gezondheid en handshake vanaf representatieve clients.
6. **Bevestig oude certificaten en keys.** Trek oude credentials in of verwijder ongebruikte kopieën wanneer afhankelijkheden zijn verwerkt; behoud geen tijdelijke overlap zonder eigenaar en einddatum.
7. **Werk inventaris en bewijs bij.** Leg serienummer/fingerprint, deploymentlocaties, validatieresultaat en volgende verlengactie vast.

## Bij verlengingsstoring

Onderzoek eerst autorisatie, DNS-validatie, CA-respons, scheduler, netwerk en opslag van de key. Verleng niet door ongedocumenteerde handmatige kopieën naar hosts te maken. Escaleer op basis van resterende geldigheidsduur en dienstkritiek; als de dienst al faalt, volg incidentbeheer.

> [!LET OP] De aangehaalde Let's Encrypt-documentatie beschrijft ACME-renewal in die dienst. Interne CA's, managed certificates en load balancers hebben eigen lifecycle- en deploymentregels.

## Veelvoorkomende fouten

- Alleen het certificaat op de load balancer vernieuwen terwijl backenddiensten ook certificaten gebruiken.
- Een certificaat controleren op datum maar SAN, chain of private-keykoppeling niet valideren.
- Automatische verlenging aannemen zonder de renewal-run en endpointdeployment te monitoren.
- De private key via tickets of chat verspreiden tijdens een noodverlenging.

## Controle achteraf

Alle endpoints presenteren het juiste certificaat en chain, de dienst werkt vanaf clients, verlengmonitoring is actief en key- en certificaatinventaris zijn bijgewerkt.

---
id: centrale-logbron-onboarding-validatie
title: Een nieuwe logbron aansluiten en de ontvangst valideren
category: security
subcategory: Logging en monitoring
description: Sluit een beveiligingsrelevante logbron gecontroleerd aan op centrale logging en bewijs dat gebeurtenissen compleet, tijdig en bruikbaar binnenkomen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [logging, SIEM, audit]
tags: [logbron, SIEM, onboarding, tijdsynchronisatie, detectie, audittrail]
related: [logbeheer-siem-concept, linux-auditd-beveiligingslogs, windows-security-event-ids-4624-4625, incidentrespons-fasen]
status: general
source: NIST SP 800-92 - Guide to Computer Security Log Management | https://csrc.nist.gov/pubs/sp/800/92/final | official | 2026-12-01
---
## Voorbereiden

Een logbron toevoegen is pas afgerond wanneer de juiste events aankomen, correct te herleiden zijn, beschermd blijven en bij detecties worden opgevolgd. Leg bron, eigenaar, eventsoorten, tijdzone, transport, retentie, classificatie, incidentcontact en use-case vast voordat je collectorconfiguratie wijzigt.

## Onboarding en validatie

1. **Bevestig bronidentiteit.** Noteer systeem-ID, omgeving, netwerkroute, logformaten en wie de bron beheert.
2. **Bepaal noodzakelijke gebeurtenissen.** Koppel de bron aan incident- of auditdoelen. Verzamel niet automatisch alle data als dat niet nodig is.
3. **Beveilig overdracht.** Gebruik goedgekeurde transport- en toegangsinstellingen; bescherm tokens, certificaten en collectorconfiguratie.
4. **Controleer tijdsynchronisatie.** Verifieer tijdzone, klokafwijking en timestampvelden zodat gebeurtenissen met andere bronnen kunnen worden gecorreleerd.
5. **Genereer gecontroleerde testevents.** Gebruik een goedgekeurde niet-destructieve actie die een herkenbare gebeurtenis oplevert, zoals een testaanmelding of serviceactie.
6. **Volg de event end-to-end.** Bevestig ontvangst, parsing, bronlabels, tijd, velden, toegangsbeperking en retentie in de centrale omgeving.
7. **Test alert en eigenaar.** Bevestig dat relevante use-cases de bron kunnen gebruiken en dat notificaties de juiste dienstdoende rol bereiken.
8. **Documenteer de baseline.** Leg verwachte eventvolumes, vertraging, health metric, eigenaar en procedure voor transport- of ingestiefouten vast.

## Doorlopend beheer

Monitor stilgevallen of plotseling gewijzigde eventstromen. Een plotselinge daling kan duiden op collectorstoring, configuratiewijziging of bronuitval; een piek kan wijzen op een incident of logging loop. Herbeoordeel bij upgrade, migratie en retentiewijziging.

> [!LET OP] Succesvolle ontvangst van één testevent bewijst geen volledige dekking. Valideer relevante eventtypen, parsing, retentie en alerting apart.

## Veelvoorkomende fouten

- Alleen transportstatus controleren en niet verifiëren hoe events worden geparsed.
- Bronnen zonder eigenaar, tijdzone of retentiedoel aansluiten.
- Een rule bouwen op velden die in productie-events ontbreken of wisselend zijn.
- Een testaccount of echte gevoelige data gebruiken zonder voorafgaande toestemming.

## Controle achteraf

Bronidentiteit, eventset, transport, tijd, parsing, retentie en alert-eigenaar zijn gevalideerd en er is een meetbare health-indicator voor uitval.

---
id: cloud-bestandsdeling-toegang-review
title: Externe en publieke cloudbestandsdeling periodiek controleren
category: security
subcategory: Gegevensbescherming en toegang
description: Review gedeelde cloudbestanden en links op eigenaar, doelgroep, gevoeligheid, noodzakelijkheid en verval of intrekking van toegang.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [cloud storage, access governance, data protection]
tags: [cloudbestanden, externe sharing, publieke link, toegangsreview, gegevensbescherming]
related: [password-hashing-encryptie-symmetrisch-asymmetrisch, entra-enterprise-app-permissies-beoordelen, privacyincident-eerste-triage-escalatie, cia-triad-least-privilege]
status: general
source: NIST SP 800-53 Rev. 5 - Access Control (AC) | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | official | 2026-12-01
---
## Doel

Cloudbestanden kunnen via gebruikers, groepen, gastaccounts of deelbare links toegankelijk zijn. Een periodieke review moet aantonen wie toegang heeft, waarom die toegang nodig is en of de inhoud nog volgens beleid gedeeld mag worden. De exacte rollen en linktypen verschillen per platform.

## Review uitvoeren

1. **Bepaal scope en eigenaar.** Selecteer de dienst, sites/shares, gevoelige gegevensklassen, externe partijen en reviewperiode.
2. **Inventariseer effectieve toegang.** Bekijk directe gebruikers, groepen, inherited permissions, gasten, links en service identities. Let op links die zonder expliciete accountselectie toegankelijk kunnen zijn.
3. **Beoordeel inhoud en doel.** Laat de data-eigenaar bepalen of delen nog nodig is, of de ontvanger nog actief is en of het document actuele gevoelige gegevens bevat.
4. **Controleer externe relaties.** Verifieer contract, leverancier, contactpersoon, projectstatus en goedgekeurde overdrachtsroute.
5. **Beperk of trek toegang in.** Verwijder ongebruikte gasten en links of beperk doelgroep en rechten via de platformprocedure. Verifieer daarna met een read-only toegangstest waar mogelijk.
6. **Onderzoek onverwachte toegang.** Controleer auditlogs en meld het aan security/privacy als gevoelige informatie mogelijk onbevoegd is ingezien of gedownload.
7. **Leg bewijs vast.** Noteer reviewed scope, eigenaar, bevindingen, besluiten, uitgevoerde wijzigingen en uitzonderingen met einddatum.

## Periodiciteit en triggers

Plan reviews op basis van gevoeligheid en risicoprofiel en voer ze ook uit bij vertrek van projectleden, contracteinde, incident of wijziging van sharingbeleid. Automatiseer rapportage waar beschikbaar, maar laat de data-eigenaar beslissen of toegang nog functioneel nodig is.

> [!WAARSCHUWING] Een link intrekken blokkeert niet noodzakelijk kopieën die ontvangers eerder hebben gedownload. Bij gevoelige blootstelling volg je ook het incident- en privacyproces.

## Veelvoorkomende fouten

- Alleen directe gebruikers nalopen en groepstoegang of linkdeling missen.
- Links verwijderen zonder te beoordelen of het document elders of in downloads bestaat.
- Een eigenaar laten reviewen zonder hem context over gevoeligheid en externe ontvangers te geven.
- Een uitzondering zonder vervaldatum laten voortbestaan.

## Controle achteraf

De effectieve doelgroep is beoordeeld door een data-eigenaar, overbodige toegang is ingetrokken, mogelijke blootstelling is geëscaleerd en bewijs is traceerbaar opgeslagen.

---
id: github-actions-cache-trust-boundary
title: GitHub Actions-caches veilig gebruiken tussen workflows
category: automatisering
subcategory: CI/CD en supply chain
description: Beperk cache keys, scopes en inhoud zodat workflows geen secrets of onbetrouwbare builddata uit een andere trustcontext hergebruiken.
kind: procedure
platform: GitHub Actions
difficulty: gevorderd
tech: [GitHub Actions, CI/CD, caching]
tags: [GitHub Actions, cache, pull request, workflow, supply chain, secrets]
related: [ci-cd-github-actions-basis, github-actions-oidc-workload-authenticatie, github-actions-artifacts-retentie-beveiliging, softwarepakket-herkomst-integriteit-controleren]
status: general
source: GitHub Docs - Dependency caching reference | https://docs.github.com/en/actions/using-workflows/caching-dependencies-to-speed-up-workflows | official | 2026-12-01
---
## Cache versus artifact

Een cache versnelt een volgende run door afgeleide dependencies of buildinput te hergebruiken. Gebruik een cache niet als enige bron van een releaseartifact of als opslag voor secrets. Workflow- en branchscopes bepalen welke runs cache-inhoud kunnen hergebruiken; controleer de huidige GitHub-documentatie voor toegangsgedrag.

## Beveiligde inrichting

1. **Bepaal cache-inhoud.** Cache alleen opnieuw opbouwbare bestanden. Sluit tokens, `.env`, private keys, credentials, deployconfiguratie en productiegegevens uit.
2. **Kies cache keys op dependencies en trustcontext.** Neem lockfiles of versies mee zodat dependencywijzigingen een nieuwe cache opleveren. Voorkom key collisions tussen niet-verwante projecten of securitygrenzen.
3. **Review workflowcontext.** Beoordeel pull requests van forks, reusable workflows en permissions. Laat niet-vertrouwde code geen gevoelige secrets uit een herbruikbare cache lezen.
4. **Valideer cachedata als input.** Behandel een herstelde cache niet als vertrouwde releasebinary; valideer dependencies en integriteit volgens het buildbeleid.
5. **Beperk toegang en duur.** Gebruik platforminstellingen passend bij repository- en branchbeleid en verwijder caches bij vermoedelijke besmetting of secretsblootstelling.
6. **Meet betrouwbaarheid.** Controleer cache hit/miss en buildresultaat; een cache is een optimalisatie, de workflow moet correct blijven wanneer de cache ontbreekt.

## Bij cacheverdenking

Stop de betreffende workflow of verwijder de verdachte cache volgens het repositorybeheerproces. Onderzoek welke runs konden lezen of schrijven, welke artifact/deployment daarvan afhing en of credentials in cachemateriaal zaten. Roteer blootgestelde secrets en maak een schone build vanuit geverifieerde dependencies.

> [!LET OP] GitHub cache scope en evictiongedrag zijn platformdetails die kunnen wijzigen. Raadpleeg de actuele documentatie bij inrichting; vertrouw niet op aannames over toegang tussen branch- of workflowtypen.

## Veelvoorkomende fouten

- Een volledige workspace cachen zonder uitsluiting van secrets.
- Een releaseartifact rechtstreeks uit een cache publiceren zonder herkomst- en integriteitscontrole.
- Pull-requestcode toegang geven tot caches waarin vertrouwde workflows gevoelige bestanden hebben geplaatst.
- Een workflow laten falen wanneer de cache niet bestaat.

## Controle achteraf

Cache-inhoud is opnieuw opbouwbaar en geheimvrij, keys reflecteren relevante input, toegang past bij trustgrenzen en builds slagen ook zonder cache.

---
id: ansible-rolling-deployment-serial
title: Ansible-wijzigingen gefaseerd uitrollen met serial en batches
category: automatisering
subcategory: Ansible
description: Beperk de impact van een playbookdeployment door hosts gefaseerd te verwerken en na iedere batch gezondheidscontroles uit te voeren.
kind: procedure
platform: Ansible
difficulty: gemiddeld
tech: [Ansible, deployment, orchestration]
tags: [Ansible, serial, rolling deployment, batch, health check, rollback]
related: [ansible-concept-playbook, ansible-check-diff-wijzigingen-valideren, linux-systemd-unit-aanmaken, terraform-iac-concept-basis]
status: official
source: Ansible Community Documentation - Strategies | https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_strategies.html | official | 2026-12-01
---
## Waarom faseren

Een playbook kan standaard meerdere hosts tegelijk behandelen. Een rolling aanpak beperkt hoeveel hosts tegelijk wijzigen en biedt ruimte om gezondheid te controleren voordat de volgende groep aan de beurt is. Een batchgrootte is geen automatische rollback en garandeert geen beschikbaarheid; ontwerp de volgorde met de dienstarchitectuur.

## Voorbereiding

1. Bepaal hostgroep, capaciteit, quorum- of redundantievoorwaarden en minimale gezonde capaciteit.
2. Maak de wijziging idempotent en review `--check --diff` plus bekende simulatiebeperkingen.
3. Definieer batchgrootte (`serial`), foutdrempel en stopcriteria passend bij het risico.
4. Definieer health checks die de daadwerkelijke dienst beoordelen, niet alleen Ansible-taskstatus.
5. Leg rollbackstappen en eigenaar vast voor software, configuratie, data of externe afhankelijkheden.

## Uitrol en controle

Een playbook kan bijvoorbeeld de scope beperken met een `serial`-waarde in de play:

```yaml change
- name: Rol applicatiewijziging gefaseerd uit
  hosts: app_servers
  serial: 2
  tasks:
    - name: Controleer dat de wijziging wordt uitgevoerd
      ansible.builtin.debug:
        msg: "Plaats hier de goedgekeurde deploymenttaken"
```

Dit is alleen een illustratief YAML-patroon; de debugtaak verandert niets. Vervang die niet direct door productieacties zonder lokale rollen, handlers, health checks en error strategy te testen.

Na iedere batch: controleer servicebeschikbaarheid, foutpercentages, logs, resourcegebruik en load balancerstatus. Stop verdere batches zodra een drempel wordt overschreden, een host onverwacht uitvalt of monitoring onvoldoende is. Noteer welke hosts al zijn bijgewerkt.

## Herstel en voortzetting

Beslis met de dienst- en wijzigingseigenaar of de batch veilig kan worden herhaald, teruggedraaid of gepauzeerd. Hervat pas nadat oorzaak, huidige hoststatus en idempotentie zijn vastgesteld. Voorkom dat een tweede run een gedeeltelijke deployment ongemerkt overslaat.

> [!WAARSCHUWING] `serial` beperkt paralleliteit, maar maakt een wijziging niet transactioneel. Database- of schemawijzigingen kunnen niet vanzelf met de applicatiebinary worden teruggedraaid.

## Veelvoorkomende fouten

- Batchgrootte kiezen zonder rekening te houden met quorum of capaciteit.
- Alleen Ansible-resultaten gebruiken als bewijs dat gebruikersverkeer gezond is.
- Een fout negeren en de volgende batches toch laten doorgaan.
- Een niet-idempotente taak herhalen na een gedeeltelijke run.

## Controle achteraf

Alle batches zijn volgens de geplande scope verwerkt, servicechecks waren per fase gezond, gedeeltelijke wijzigingen zijn bekend en afsluitende monitoring voldoet aan de changecriteria.

---
id: terraform-plan-review-drift
title: Terraform-plans reviewen op drift en onverwachte wijzigingen
category: automatisering
subcategory: Infrastructure as Code
description: Vergelijk Terraform-configuratie, state en actuele infrastructuur en keur alleen een plan goed waarvan de acties bij de bedoelde wijziging passen.
kind: procedure
platform: Terraform
difficulty: gemiddeld
tech: [Terraform, IaC, change review]
tags: [Terraform, plan, drift, infrastructure, review, destroy]
related: [terraform-iac-concept-basis, terraform-state-lock-backup-herstel, ansible-check-diff-wijzigingen-valideren, security-uitzondering-risicoacceptatie]
status: official
source: HashiCorp Developer - terraform plan command | https://developer.hashicorp.com/terraform/cli/commands/plan | official | 2026-12-01
---
## Wat een plan vergelijkt

`terraform plan` leest de huidige state en remote objecten, vergelijkt die met de configuratie en stelt acties voor. Het plan zelf voert de voorgestelde wijziging niet uit, maar bevat mogelijk gevoelige waarden. Ook kan de uiteindelijke werkelijkheid veranderen na een speculative plan als remote wijzigingen plaatsvinden vóór apply.

## Reviewprocedure

1. **Bevestig context.** Controleer repository/commit, workspace, backend, cloudaccount, regio en toegangsidentiteit.
2. **Genereer een actuele plan.** Gebruik dezelfde configuratie en providercontext als de beoogde uitvoering; voorkom gelijktijdige state-writes.
3. **Lees alle acties.** Beoordeel creates, updates, replaces en destroys. Zoek naar vervanging van stateful resources, onverwachte identity/permission changes, netwerkopeningen en resourcebewegingen.
4. **Onderscheid gewenste wijziging van drift.** Bepaal of afwijking bewust buiten Terraform is aangepast, door autoscaling of een platformproces ontstond, of wijst op config/statefout.
5. **Controleer impact en herstel.** Bevestig back-up, afhankelijkheden, downtime, dataretentie en rollback voor destructieve of niet-reversibele acties.
6. **Laat een onafhankelijke reviewer tekenen.** Een plan met onverwachte acties wordt teruggestuurd voor onderzoek, niet toegepast om de drift stilzwijgend te overschrijven.
7. **Ververs vóór apply.** Gebruik het definitieve, actuele plan binnen de goedgekeurde workflow; een oude review is geen goedkeuring voor een inmiddels gewijzigde omgeving.

## Planbestanden beschermen

Een opgeslagen plan kan cleartext gevoelige waarden bevatten, ook als terminaloutput die maskeert. Sla planbestanden alleen op waar toegang en retentie expliciet zijn geregeld, deel ze niet publiek en verwijder tijdelijke kopieën volgens beleid.

> [!GEVAAR] Terraform kan een buiten-de-code aangebrachte configuratie terugzetten of resources vervangen/verwijderen. Beoordeel drift en destroy-acties vóór apply en gebruik geen plan van een andere workspace of backend.

## Veelvoorkomende fouten

- Een plan goedkeuren omdat de samenvatting klein lijkt zonder individuele resource-acties te bekijken.
- Verwachte drift automatisch terugschrijven zonder eigenaar of impactreview.
- Een oud plan uitvoeren nadat remote infrastructuur is gewijzigd.
- Een planartifact als geheimvrij beschouwen.

## Controle achteraf

De juiste context en actuele plan zijn onafhankelijk beoordeeld, drift heeft een eigenaar en toegepaste acties komen overeen met de change en herstelvoorwaarden.

---
id: python-pip-hash-pinned-dependencies
title: Python-dependencies vastpinnen en met hashes installeren
category: automatisering
subcategory: Python en dependencybeheer
description: Maak Python-installaties reproduceerbaarder door dependencies en transitive packages vast te leggen en pip hash-checking te gebruiken.
kind: procedure
platform: Python en pip
difficulty: gevorderd
tech: [Python, pip, dependency management]
tags: [pip, requirements, hash, dependency pinning, supply chain, Python]
related: [python-venv-pip-requests-json, softwarepakket-herkomst-integriteit-controleren, powershell-modules-psgallery-profiel, github-actions-cache-trust-boundary]
status: official
source: pip Documentation - Secure installs | https://pip.pypa.io/en/stable/topics/secure-installs/ | official | 2026-12-01
---
## Doel

Een versieconstraint alleen maakt een installatie niet volledig reproduceerbaar en verifieert de inhoud van distributies niet. pip hash-checking vereist hashes voor alle requirements en dependencies, en requirements moeten gepind zijn. Kies een dependencybeheerproces dat past bij het project en de platformen waarop de omgeving wordt gebouwd.

## Beheerde dependencyset

1. Gebruik een virtual environment en leg de Python- en pip-context vast.
2. Pin directe en transitieve dependencies op concrete versies volgens de projectprocedure.
3. Genereer of verkrijg hashes voor de distributies die daadwerkelijk worden gebruikt; neem meerdere hashes op als verschillende platformwheels zijn toegestaan.
4. Review packagebron, release, licentie en bekende kwetsbaarheden voordat de lock-/requirementswijziging wordt geaccepteerd.
5. Bewaar het bestand in versiebeheer, zonder private indexcredentials of tokens.
6. Test een schone installatie in CI en controleer dat alle dependencies door hash-checking worden afgedekt.
7. Update dependencies gecontroleerd, valideer nieuwe hashes en voer tests en kwetsbaarheidsscans uit.

Een installatiestap kan `--require-hashes` afdwingen nadat het requirementsbestand volledig is voorbereid:

```bash change
python -m pip install --require-hashes -r requirements.txt
```

Deze vlag activeert hash-checking voor alle packages; een onvolledige lijst wordt geweigerd. Gebruik alleen een door het project goedgekeurd requirementsbestand en interpreteromgeving.

## Beperkingen

Hashes beschermen tegen een distributie die niet overeenkomt met de lokaal vastgelegde digest. Ze bewijzen niet dat de eerste hash of package veilig was. Als hashwaarden uitsluitend van dezelfde onbetrouwbare downloadbron komen, beschermt dat niet tegen broncompromis. Beveilig ook packageindex, review en buildomgeving.

> [!LET OP] pip-gedrag kan per versie veranderen. Raadpleeg actuele pip-documentatie, vooral bij het combineren van hash-checking met lokale directories, VCS-URLs of editable installs.

## Veelvoorkomende fouten

- Alleen directe packages hashen en transitive dependencies vergeten.
- Versie niet pinnen, waardoor toekomstige distributies onverwacht anders zijn.
- Een hash van een onbetrouwbare bron als volledige integriteitsgarantie zien.
- Private index-token in requirements, logs of buildartifact opslaan.

## Controle achteraf

Schone builds installeren uit een gepinde, volledige dependencyset, pip valideert hashes en de packagebron en releasewijzigingen zijn reviewbaar.

---
id: linux-ssh-hostkey-rotatie
title: SSH-serverhostkeys vervangen zonder beheerclients te verrassen
category: linux
subcategory: SSH en remote beheer
description: Plan hostkeyvervanging met verificatie van serveridentiteit, distributie van nieuwe fingerprints en gecontroleerde migratie van clients.
kind: procedure
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [Linux, OpenSSH, SSH host keys]
tags: [SSH, host key, fingerprint, known_hosts, rotatie, MITM]
related: [linux-ssh-sleutels, ssh-hardening, linux-systemd-unit-aanmaken, incidentrespons-fasen]
status: general
source: OpenBSD manual - ssh-keygen(1) | https://man.openbsd.org/ssh-keygen.1 | official | 2026-12-01
source: OpenBSD manual - sshd(8) | https://man.openbsd.org/sshd.8 | official | 2026-12-01
---
## Hostkey versus gebruikerssleutel

Een SSH-serverhostkey helpt clients de serveridentiteit te herkennen; dit is iets anders dan de persoonlijke gebruikerssleutel waarmee een beheerder inlogt. Een onverwachte hostkeywijziging kan op gepland onderhoud, keyverlies of een man-in-the-middle-risico wijzen. Verwijder een waarschuwing niet routinematig uit `known_hosts` zonder onafhankelijke verificatie.

## Gecontroleerde rotatie

1. **Bepaal reden en scope.** Noteer servernamen, adressen, gebruikte hostkeytypen, clients, automatisering en reden voor vervanging.
2. **Verifieer beheerroute.** Gebruik een onafhankelijk beheerpad of console om de nieuwe publieke fingerprint te controleren; vertrouw niet uitsluitend op de eerste SSH-verbinding.
3. **Maak en bescherm de nieuwe key volgens lokale OpenSSH- en PKI-procedure.** Beperk toegang tot private hostkeymateriaal en registreer eigenaar en generatie.
4. **Publiceer fingerprint via vertrouwd kanaal.** Informeer beheerders, CI-runners, monitoring en automation vóór de omschakeling.
5. **Installeer gecontroleerd.** Volg distributieprocedure voor serverconfiguratie en herlaad of herstart SSH alleen volgens de lokale servicehandleiding. Houd bestaande beheersessie en consoletoegang beschikbaar.
6. **Test vanaf representatieve clients.** Vergelijk ontvangen fingerprints met het onafhankelijk gepubliceerde bewijs en controleer beheer-, automation- en monitoringverbindingen.
7. **Werk bekende hosts bij.** Verwijder of vervang oude entries alleen via de beheerde route nadat de nieuwe serveridentiteit is bevestigd.
8. **Trek oude key in en documenteer.** Bewaar geen ongebruikte private key zonder noodzaak; registreer nieuwe fingerprints en voltooiende controles.

## Bij onverwachte keywijziging

Pauzeer geautomatiseerde vertrouwensacceptatie. Bevestig via console, assetbeheerder of ander onafhankelijk kanaal welke key hoort bij de bedoelde host. Onderzoek DNS, IP-adres, proxy/jump host en serverwijzigingen. Behandel een niet-bevestigde wijziging als mogelijk security-incident.

> [!WAARSCHUWING] `StrictHostKeyChecking=no` of het blind verwijderen van een `known_hosts`-entry onderdrukt identiteitscontrole en kan een aanval verbergen.

## Controle achteraf

De nieuwe fingerprint is onafhankelijk bevestigd en gecommuniceerd, alle bekende clients vertrouwen de juiste host en de oude private key is ingetrokken of veilig vernietigd.

---
id: linux-cgroup-v2-geheugenlimiet-diagnose
title: Geheugenlimieten en OOM-events in cgroup v2 onderzoeken
category: linux
subcategory: Geheugen en procesbeheer
description: Onderscheid systeemwijde geheugenuitputting van een cgroup-limiet en koppel memory pressure aan de juiste service of container.
kind: troubleshooting
platform: Linux met cgroup v2
difficulty: gevorderd
tech: [Linux, cgroup v2, memory controller, systemd]
tags: [cgroup v2, memory.max, OOM, memory pressure, systemd, containers]
related: [linux-swap-geheugen-oom, linux-open-file-limieten-troubleshooting, linux-systemd-unit-aanmaken, docker-basis-run-ps-logs]
status: general
source: Linux kernel documentation - Control Group v2 | https://docs.kernel.org/admin-guide/cgroup-v2.html | official | 2026-12-01
source: systemd manual - systemd.resource-control | https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html | official | 2026-12-01
---
## Symptoom

Een proces kan door een cgroup-geheugenlimiet worden beëindigd terwijl de host nog geheugen heeft. Andersom kan systeemwijde memory pressure processen raken zonder dat één unit de primaire oorzaak is. Container runtimes en systemd kunnen verschillende cgroups beheren.

## Diagnose

1. Leg proces, service/container, tijdstip, kernelversie en gebruikersimpact vast.
2. Controleer kernel- en servicejournals op OOM-killer- of cgroupgeheugenmeldingen.
3. Bepaal of het systeem cgroup v2 gebruikt en identificeer de juiste cgroup voor de workload.
4. Bekijk cgroup-geheugenwaarden en events volgens de kernel-documentatie, waaronder gebruik, `memory.max` en relevante `memory.events`-tellers.
5. Vergelijk met hostgeheugen, swap, gelijktijdigheid, werklastpiek, recente deploys en procesgedrag.
6. Controleer systemd resource directives of containerlimieten vanuit de eigenaar van de betreffende runtime.
7. Beoordeel of oorzaak een memory leak, te kleine limiet, workloadpiek of hostcapaciteit is voordat je limiet verhoogt.

## Maatregelen

Verander één limiet tegelijk via de beheerde unit- of orchestratorconfiguratie. Bepaal eerst of host andere workloads kan blijven bedienen en stel meetbare acceptatiecriteria vast. Test representatieve belasting, bewaak zowel cgroup- als hostniveau en documenteer rollback. Een hogere limiet kan alleen een lek uitstellen en hostbrede uitputting verergeren.

> [!LET OP] De exacte cgroupbestanden en systemd-properties zijn versie- en runtimeafhankelijk. Gebruik kernel- en systemd-documentatie passend bij de geïnstalleerde omgeving.

## Veelvoorkomende fouten

- Alleen `free` op hostniveau bekijken en een containerlimiet missen.
- Een hostbrede sysctl wijzigen om een probleem in één service op te lossen.
- Limiet verhogen zonder memory trend of workload te analyseren.
- OOM-event aanzien voor een gewone process crash zonder resourcecontext.

## Controle achteraf

Het incident is aan host- of cgroupniveau gekoppeld, memory events zijn niet blijven oplopen na de maatregel en workload en host blijven binnen capaciteit.

---
id: debian-apt-repository-signatuurbeheer
title: APT-repositorybronnen en pakketondertekening beoordelen
category: linux
subcategory: Pakketbeheer en softwarevertrouwen
description: Beheer Debian APT-bronnen en ondertekeningssleutels via een vertrouwde, controleerbare repositoryconfiguratie.
kind: procedure
platform: Debian en afgeleiden met APT
difficulty: gevorderd
tech: [Debian, APT, OpenPGP]
tags: [APT, Debian, repository, signing key, apt-secure, package integrity]
related: [linux-apt-pakketbeheer, linux-dnf-rpm-pakketbeheer, softwarepakket-herkomst-integriteit-controleren, patchmanagement-procedure]
status: official
source: Debian Handbook - Authenticating packages | https://www.debian.org/doc/manuals/debian-handbook/sect.package-authentication.en.html | official | 2026-12-01
source: Debian manpage - apt-secure(8) | https://manpages.debian.org/unstable/apt/apt-secure.8.en.html | official | 2026-12-01
---
## Wat APT-authenticatie doet

APT gebruikt repositorymetadata en ondertekening om de herkomst en integriteit van pakketindexen te controleren. Deze controle vertrouwt op keyrings en repositoryconfiguratie die de beheerder heeft ingericht. Een vertrouwde handtekening betekent niet dat een pakket inhoudelijk veilig of passend is; de repository moet ook goedgekeurd zijn.

## Bron beoordelen

1. **Inventariseer actieve bronnen.** Noteer URI, suite/codenaam, componenten, keyring en eigenaar uit APT-bronbestanden.
2. **Bevestig repository-eigenaar en doel.** Controleer of bron, release en signing key via een onafhankelijk vertrouwd kanaal zijn goedgekeurd.
3. **Gebruik repository-specifieke trust.** Volg de Debian-handleiding voor een gescheiden keyring en scoped trust (zoals `Signed-By`) in plaats van een sleutel onnodig globaal te vertrouwen.
4. **Review sleutelrotatie.** Controleer aangekondigde fingerprint, overlap/overgang, geldigheid en intrekking via de officiële distributie- of leveranciercommunicatie.
5. **Controleer update-uitvoer.** Onderzoek ontbrekende handtekeningen, verlopen sleutels, onbekende suites of metadatafouten; omzeil de beveiligingswaarschuwing niet.
6. **Beheer wijzigingen via change control.** Verwijder onnodige bronnen, houd bronbestanden versioned en bewaak onverwachte repositorywijzigingen.

## Bij verificatiefout

Pauzeer installatie en update vanaf de betreffende bron. Bewaar foutmelding, bronconfiguratie en fingerprintinformatie. Bevestig via onafhankelijke leverancier- of Debian-documentatie of sprake is van een geplande rotatie. Escaleer onverwachte keywijziging of broninjectie naar security.

> [!WAARSCHUWING] Gebruik geen `trusted=yes`, schakel signaturevalidatie niet uit en voeg geen onbekende key toe om een `apt update`-fout stil te maken.

## Veelvoorkomende fouten

- Sleutel en repository-URL van dezelfde onbevestigde bron overnemen.
- Een signing key globaal vertrouwen terwijl slechts één repo haar nodig heeft.
- `apt-key`-instructies uit oude handleidingen blijven toepassen zonder actuele Debian-procedure te controleren.
- Een geldige handtekening als volledige pakketveiligheidsbeoordeling behandelen.

## Controle achteraf

Elke ingeschakelde bron heeft een eigenaar en passende trustscope, sleutelrotatie is geverifieerd, signaturefouten blokkeren de installatie en bronwijzigingen zijn traceerbaar.

---
id: linux-systemd-unit-afhankelijkheden-diagnose
title: systemd-unitafhankelijkheden en startvolgorde diagnosticeren
category: linux
subcategory: Diensten en boot
description: Onderzoek waarom een systemd-service te vroeg, te laat of helemaal niet start door dependencies en ordering directives van de unit te controleren.
kind: troubleshooting
platform: Linux met systemd
difficulty: gevorderd
tech: [Linux, systemd, unit dependencies]
tags: [systemd, After, Requires, Wants, ordering, boot dependency]
related: [linux-systemd-unit-aanmaken, linux-systemctl-journalctl, linux-systemd-timer-beheer-diagnose, linux-diagnosepad-service-start-niet]
status: official
source: systemd manual - systemd.unit | https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html | official | 2026-12-01
source: systemd manual - systemd.special | https://www.freedesktop.org/software/systemd/man/latest/systemd.special.html | official | 2026-12-01
---
## Dependencies en ordering zijn verschillend

`Wants=` en `Requires=` beschrijven dependencyrelaties; `After=` en `Before=` beschrijven ordering. Een unit kan dus een dependency hebben zonder dat zij automatisch na die unit start. Ook betekent `After=` op zichzelf niet dat de andere unit wordt gestart.

## Diagnose

```bash safe
systemctl status app.service
systemctl show app.service -p Requires -p Wants -p After -p Before
systemctl list-dependencies app.service
```

1. Bevestig unitnaam, host en startdoel (handmatig, boot, timer of socket).
2. Lees effectieve unit en drop-ins; noteer welke directives uit package, vendor of lokale override komen.
3. Controleer of vereiste mount, netwerk, socket, database of andere unit daadwerkelijk bestaat en gezond is.
4. Vergelijk `Requires=`/`Wants=` met orderingregels en bepaal of de gewenste relatie semantisch klopt.
5. Bekijk journal- en dependencyfouten op de betrokken units en de boot/run die mislukte.
6. Pas dependency alleen aan als de applicatie-eigenaar de vereiste volgorde bevestigt; prefereer readiness/ retry in servicecode als dependency status geen echte beschikbaarheid garandeert.
7. Test handmatig, bij restart en in de relevante boot- of schedulingcontext.

## Herstel

Gebruik een unit drop-in of pakketbeheerroute volgens lokale conventie en documenteer de vorige toestand. Herlaad unitconfiguratie en controleer de effectieve waarden nadat je de wijziging hebt toegepast. Houd rekening met failure propagation: `Requires=` kan de afhankelijke unit stoppen als de vereiste unit uitvalt, terwijl `Wants=` losser gedrag heeft.

> [!LET OP] Een netwerk-online target of database-service actief betekent niet altijd dat de externe dienst al aanvragen accepteert. Controleer applicatieready-state en retrygedrag.

## Veelvoorkomende fouten

- `After=` toevoegen en aannemen dat dit de andere service start.
- Alleen `systemctl status` van de applicatie bekijken en falende dependencies missen.
- Een lange sleeps als permanente oplossing toevoegen zonder de echte readiness-conditie te kennen.
- `Requires=` gebruiken waar een tijdelijke afhankelijkheidsfout de applicatie onnodig moet stoppen.

## Controle achteraf

De gewenste dependency en startvolgorde zijn expliciet, effectieve unitconfiguratie is bevestigd en start-, restart- en failuregedrag zijn getest.

---
id: postgresql-wal-archivering-healthcheck
title: PostgreSQL-WAL-archivering controleren op achterstand en fouten
category: applicaties-databases
subcategory: PostgreSQL
description: Monitor PostgreSQL archive-status en onderzoek mislukte WAL-archivering voordat opslaggroei of verlies van PITR-beschikbaarheid ontstaat.
kind: troubleshooting
platform: PostgreSQL
difficulty: gevorderd
tech: [PostgreSQL, WAL, archive_mode, pg_stat_archiver]
tags: [PostgreSQL, WAL, archiving, PITR, archive_command, pg_stat_archiver]
related: [postgresql-back-up-pg-dump-restore, backup-testen-hersteltest-draaiboek, postgresql-replicatielag-monitoren, sql-backup-restore]
status: official
source: PostgreSQL Documentation - The Cumulative Statistics System | https://www.postgresql.org/docs/current/monitoring-stats.html | official | 2026-12-01
source: PostgreSQL Documentation - Continuous Archiving and Point-in-Time Recovery | https://www.postgresql.org/docs/current/continuous-archiving.html | official | 2026-12-01
---
## Waarom archivering monitoren

Point-in-time recovery kan afhankelijk zijn van een complete basisback-up plus de benodigde WAL-archieven. Een `archive_command`- of archiverfout kan de herstelketen onderbreken en WAL-bestanden op de primaire server laten opstapelen. Een groene basisback-up alleen bewijst niet dat de nieuwste WAL veilig is gearchiveerd.

## Status bekijken

```sql safe
SELECT archived_count, last_archived_wal, last_archived_time,
       failed_count, last_failed_wal, last_failed_time, stats_reset
FROM pg_stat_archiver;
```

Vergelijk deze waarden op meerdere meetmomenten en met de verwachte WAL-productie. `failed_count` is cumulatief sinds `stats_reset`; interpreteer een non-zero waarde daarom met tijd en trend. Controleer bij stille databases ook of nieuwe WAL-generatie heeft plaatsgevonden.

## Diagnosepad

1. Bevestig cluster, primaire/standbyrol, tijdvenster en of archivering onderdeel is van herstelontwerp.
2. Controleer `archive_mode`, gebruikte archiverinstelling en PostgreSQL-logs volgens lokale rechten.
3. Controleer doelopslag, vrije ruimte, permissies van de PostgreSQL-serviceaccount, netwerk en archive-tooluitvoer.
4. Vergelijk de laatste succesvolle archivering en fouten met WAL-directorygroei en back-uphistorie.
5. Controleer externe archive repository op aanwezigheid, volledigheid en retentie; neem niet aan dat een hogere WAL-bestandsnaam alle eerdere bestanden bewijst.
6. Herstel de foutbron via change management en laat archivering opnieuw doorgaan.
7. Valideer herstelbaarheid met een periodieke PITR-test en bewaar gebruikte backup/WAL-range.

Verwijder geen WAL-bestanden handmatig om schijfruimte te winnen. Als de archiefbestemming vol of onbereikbaar is, escaleer op basis van beschikbare opslag en verliesrisico.

> [!GEVAAR] Het verwijderen van benodigde WAL kan point-in-time recovery onmogelijk maken. Pas archive-configuratie of retentie alleen aan met DBA, back-upeigenaar en herstelplan.

## Veelvoorkomende fouten

- `last_archived_wal` als bewijs gebruiken dat alle oudere WAL succesvol zijn verwerkt.
- Cumulatieve `failed_count` zonder `stats_reset` interpreteren als recente storing.
- Archiefbestanden opschonen op basis van alleen leeftijd zonder keten- en retentiebeleid.
- Een SQL-back-up hebben maar nooit testen dat WAL en base backup samen herstellen.

## Controle achteraf

Archivertrend is gezond, benodigde WAL-bestanden zijn aanwezig en beschermd, primaire opslag groeit niet onverwacht en PITR-herstel is met de relevante keten getest.

---
id: mongodb-replica-set-status-diagnose
title: MongoDB replica set-status en replicatievertraging onderzoeken
category: applicaties-databases
subcategory: MongoDB
description: Beoordeel de rol en gezondheid van replica-setleden en onderzoek lag aan de hand van statusinformatie, logs en workloadsignalen.
kind: troubleshooting
platform: MongoDB
difficulty: gevorderd
tech: [MongoDB, replica set, oplog]
tags: [MongoDB, replica set, rs.status, replication lag, oplog, failover]
related: [nosql-redis-mongodb-concepten, database-replicatie-ha-concept, postgresql-replicatielag-monitoren, backup-testen-hersteltest-draaiboek]
status: official
source: MongoDB Manual - Troubleshoot Replica Sets | https://www.mongodb.com/docs/manual/tutorial/troubleshoot-replica-sets/ | official | 2026-12-01
source: MongoDB Manual - Replica Set Member States | https://www.mongodb.com/docs/manual/reference/replica-states/ | official | 2026-12-01
---
## Status uitlezen

Voer vanuit een geautoriseerde `mongosh`-sessie op de replica set `rs.status()` uit om de huidige memberstatus te bekijken. De functie retourneert een momentopname en vervangt geen monitoring over tijd.

```javascript safe
rs.status()
```

Controleer primary/secondary/arbiterrollen, health, state, heartbeat, laatste berichten en eventuele memberfouten. Deel geen output met gevoelige interne adressen buiten het beheerkanaal.

## Diagnosepad

1. Bevestig cluster, member, clientimpact en tijdstip van de waargenomen lag.
2. Controleer dat members elkaar via verwachte hostnamen en netwerkroute kunnen bereiken.
3. Vergelijk oplog-voortgang en replication lag over meerdere meetmomenten.
4. Onderzoek disk throughput, CPU, netwerk, langlopende operaties en omvang van bulk writes op de primary.
5. Controleer of laggende member de beschikbare oplogwindow nadert; beoordeel gevolgen voor herstel of her-sync met MongoDB-eigenaar.
6. Controleer logs van de member die niet gezond is en bepaal of sprake is van `RECOVERING`, `ROLLBACK`, `UNKNOWN` of een andere status.
7. Escaleer voordat je member verwijdert, opnieuw seedt, primary forceert of replica set-configuratie wijzigt.

## Herstelkeuze

Een kortdurende lag kan door workload of storage worden veroorzaakt; een member die langer dan de oplogwindow achterloopt kan mogelijk niet simpelweg verder toepassen. De juiste herstelroute hangt af van oplogretentie, backup, memberdata en de versie. Laat DBA de topologie en herstelbaarheid bevestigen.

> [!WAARSCHUWING] Forceer geen primary election en herbouw geen member op basis van één statusuitvoer. Controleer quorum, member health, oplog en actuele MongoDB-procedure.

## Veelvoorkomende fouten

- `rs.status()` eenmalig lezen en een trend afleiden.
- Een memberstatus als directe maat voor gebruikersconsistency behandelen.
- Server verwijderen terwijl een netwerk- of diskprobleem de echte oorzaak is.
- Een rollback- of re-sync-situatie als gewone lag behandelen.

## Controle achteraf

Alle members zijn geïdentificeerd, voortgang en lag zijn herhaald gemeten, oorzaak en oplogrisico zijn beoordeeld en applicatiegedrag voldoet weer aan de replicatie-eis.

---
id: mysql-slow-query-log-analyseren
title: MySQL slow query log veilig analyseren
category: applicaties-databases
subcategory: MySQL en MariaDB
description: Gebruik de MySQL slow query log om kandidaten voor queryoptimalisatie te vinden en koppel logregels aan workload en queryplan.
kind: troubleshooting
platform: MySQL
difficulty: gemiddeld
tech: [MySQL, slow query log, SQL]
tags: [MySQL, slow query log, long_query_time, performance, mysqldumpslow]
related: [mysql-mariadb-installatie-beheer-cli, sql-explain-query-performance, database-connection-pool-uitputting-diagnose, applicatie-logs-onderhoud-updates]
status: official
source: MySQL Reference Manual - The Slow Query Log | https://dev.mysql.com/doc/refman/8.0/en/slow-query-log.html | official | 2026-12-01
source: MySQL Reference Manual - mysqldumpslow | https://dev.mysql.com/doc/refman/8.0/en/mysqldumpslow.html | official | 2026-12-01
---
## Doel en beperkingen

De slow query log bevat statements die aan ingestelde voorwaarden voldoen, zoals `long_query_time` en `min_examined_row_limit`. Acquisitietijd van locks telt niet als uitvoeringstijd; logvolgorde kan daardoor afwijken van startvolgorde. De log toont kandidaten voor onderzoek, geen volledige performanceanalyse.

## Analyseproces

1. **Bevestig configuratie en scope.** Controleer of slow logging actief is, relevante instellingen, loggingbestemming, omvang, rotatie en gevoeligheid van querytekst.
2. **Kies een begrensd tijdvak.** Houd rekening met deployment, piekbelasting, databasegroei en logrotatie.
3. **Groepeer terugkerende queries.** Gebruik waar passend `mysqldumpslow` om vergelijkbare patronen te samenvatten; valideer daarna representatieve statements en bindings.
4. **Prioriteer op impact.** Combineer duur met uitvoeringsfrequentie, totale DB-belasting, latencybudget en getroffen gebruikers.
5. **Onderzoek queryplan en data.** Gebruik `EXPLAIN` of passende veilige analyse in een geschikte omgeving; controleer indexselectiviteit, joins, filters en resultaatomvang.
6. **Test één wijziging.** Werk met query- of applicatie-eigenaar, meet dezelfde workload en beoordeel regressies.
7. **Beheer logdata.** Beperk toegang, retentie en export; query's kunnen identifiers of gevoelige waarden bevatten.

## Configuratiewijzigingen

Verander `long_query_time` of loginstellingen pas na impactbeoordeling: een lagere drempel kan veel meer disk- en I/O-gebruik opleveren. Maak een tijdgebonden meetplan en herstel na het onderzoek de gewenste productie-instelling via change management.

> [!LET OP] Slow-logregistratie hangt af van serverconfiguratie, versie en querytype. Afwezigheid van een statement in de log bewijst niet dat de query snel was.

## Veelvoorkomende fouten

- Alleen de langste individuele regel verbeteren terwijl frequente middelmatige queries de grootste belasting veroorzaken.
- Logbestanden extern delen zonder queryparameters en persoonsgegevens te beoordelen.
- Lock wait en queryduur door elkaar halen.
- Logging intensiever maken zonder retentie of diskcapaciteit te controleren.

## Controle achteraf

Grootste terugkerende workloadbijdragen zijn geïdentificeerd, een wijziging is met dezelfde metrieken geëvalueerd en slow-logvolume en toegang blijven beheerst.

---
id: sql-server-transactielog-hergebruik-diagnose
title: SQL Server-transactielog niet herbruikbaar: log_reuse_wait onderzoeken
category: applicaties-databases
subcategory: SQL Server
description: Verklaar waarom SQL Server transactielogruimte niet kan hergebruiken door de actuele wait-status te onderzoeken voordat je logbestanden wijzigt.
kind: troubleshooting
platform: Microsoft SQL Server
difficulty: gevorderd
tech: [SQL Server, transaction log, sys.databases]
tags: [SQL Server, log_reuse_wait_desc, transaction log, log full, checkpoint]
related: [sql-server-transactielog-backup-pitr, sql-backup-restore, sql-transacties-indexen, sql-server-agent-jobs-foutdiagnose]
status: official
source: Microsoft Learn - sys.databases (Transact-SQL) | https://learn.microsoft.com/en-us/sql/relational-databases/system-catalog-views/sys-databases-transact-sql?view=sql-server-ver17 | official | 2026-12-01
---
## Wat de status betekent

SQL Server kan logruimte pas hergebruiken wanneer herstel- en enginecondities dat toestaan. De kolom `log_reuse_wait_desc` geeft de actuele reden waarom log truncation wacht. Mogelijke waarden hangen af van SQL Server-versie en features; het is een diagnostische aanwijzing, geen bevel om logbestand te verwijderen.

```sql safe
SELECT name, recovery_model_desc, log_reuse_wait_desc
FROM sys.databases
WHERE name = N'ApplicatieDB';
```

Vervang de databasenaam door de exacte target en controleer servercontext voordat je de uitvoer rapporteert.

## Diagnose per oorzaak

1. **`LOG_BACKUP`:** controleer recovery model en of de logback-upjob slaagt en de juiste database/keten afdekt. Een full backup vervangt de logback-up niet bij log chain onderhoud.
2. **`ACTIVE_TRANSACTION`:** identificeer langlopende transactie en eigenaar; controleer applicatie- en blockingcontext voordat je sessies beëindigt.
3. **`ACTIVE_BACKUP_OR_RESTORE`:** bevestig een lopende data- of restoreoperatie en wacht op gecontroleerde afronding.
4. **`AVAILABILITY_REPLICA` of replicatiegerelateerde status:** controleer de betrokken replica- of distributiestatus en escaleer naar de eigenaar van HA/replicatie.
5. **`CHECKPOINT` of andere enginewait:** volg Microsoft-documentatie voor de specifieke waarde en workload; controleer datafile-I/O en relevante features.
6. Controleer daarnaast logbestandsgrootte, groeigeschiedenis, vrije volumeopslag en applicatiefouttijd.

## Herstel

Los de oorzaak op volgens de passende back-up-, transacties-, restore- of HA-procedure. Vergroot logbestand alleen na capaciteit- en groeiplanreview. Shrink niet als standaardmaatregel: het verandert bestandsgrootte, maar lost de oorzaak van niet-hergebruik niet op en kan hergroei veroorzaken.

> [!GEVAAR] Verwijder of detach het transactielogbestand niet en verbreek geen logketen om ruimte vrij te maken. Dit kan herstelmogelijkheden beschadigen.

## Veelvoorkomende fouten

- Logbestand shrinken voordat `log_reuse_wait_desc` is verklaard.
- Recovery model wijzigen zonder back-up- en herstelimpact te beoordelen.
- Logback-ups overslaan terwijl Full recovery en point-in-time herstel vereist zijn.
- De actuele waitstatus als enige maat voor totale logdruk behandelen.

## Controle achteraf

De log reuse wait is verdwenen of verklaard, geplande logback-ups/replicatie zijn hersteld, groei blijft beheerst en het hersteldoel is opnieuw bevestigd.
