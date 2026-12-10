---
id: browser-in-the-browser-phishing-herkennen
title: Browser-in-the-browser-phishing: nagemaakte aanmeldvensters herkennen
category: security
subcategory: social engineering
description: Hoe nep-pop-ups een echt aanmeldvenster nabootsen en hoe gebruikers zo'n nepvenster ontmaskeren.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Webbrowser, Wachtwoordmanager]
tags: [browser-in-the-browser, phishing, aanmeldvenster, adresbalk, wachtwoordmanager]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij browser-in-the-browser-phishing toont een website een pop-upvenster dat eruitziet als een echt aanmeldvenster van een bekende dienst, compleet met een adresbalk en een slotje. Het venster is geen echte browser, maar een opgemaakt element binnen de webpagina. Wie alleen naar de vormgeving kijkt, vult zijn inloggegevens in bij de aanvaller. Dit artikel laat zien aan welke signalen je het nepvenster herkent.

## Kenmerken van een nepvenster

| Signaal | Echt venster | Nepvenster |
| :--- | :--- | :--- |
| Slepen | Kan buiten het browservenster worden gesleept | Stopt bij de rand van de pagina |
| Browser minimaliseren | Een los aanmeldvenster is een eigen venster van de browser | Verdwijnt altijd samen met de pagina waarin het getekend is |
| Adresbalk | Is van de browser en toont het werkelijke domein | Is een tekening en kan elk adres tonen, ook precies het juiste |
| Wachtwoordmanager | Biedt de inloggegevens aan op het opgeslagen domein | Biedt niets aan, omdat het werkelijke domein anders is |

## Veilige werkwijze

1. Open de dienst altijd via een bladwijzer die je zelf hebt opgeslagen, of typ het adres in een nieuw tabblad.
2. Sluit een aanmeldvenster dat onverwacht opent en begin opnieuw vanaf je bladwijzer.
3. Gebruik een wachtwoordmanager. Die vult alleen in op het juiste domein.
4. Meld verdachte pagina's direct bij de servicedesk. Heb je al gegevens ingevuld, wijzig dan het wachtwoord via je bladwijzer en laat actieve sessies intrekken.

## Voorbeeld

Een website biedt aan om in te loggen met een bekende dienst en er verschijnt een venstertje met het juiste adres en een slotje. Sleep het aan de bovenkant naar de rand van het scherm. Blijft het binnen de pagina steken, dan is het nagemaakt: het adres en het slotje daarin zijn dan alleen plaatjes of opmaak. Alleen de adresbalk van de browser zelf zegt iets, en die hoort bij de website die het venstertje toont.

## Veelgemaakte fouten

- **Vertrouwen op het logo**: een kopie van een logo of kleurenschema zegt niets over de herkomst.
- **Een venster een stukje verplaatsen en denken dat het echt is**: ook een nepvenster kun je binnen de pagina verschuiven. Pas buiten het browservenster zie je het verschil.
- **Doorgaan als de wachtwoordmanager niets invult**: dat is een signaal om te stoppen en het adres te controleren.

## Controle achteraf

- Open de dienst via een bladwijzer en controleer in de adresbalk van de browser dat je op het juiste domein inlogt.
- Test in een testomgeving met een nepvenster of de wachtwoordmanager weigert te vullen op een ander domein.
- Controleer of gebruikers weten waar ze verdachte aanmeldingen melden.

---
id: callback-phishing-toad-telefonisch
title: Callback-phishing: aanvallen die beginnen met een mail en eindigen aan de telefoon
category: security
subcategory: social engineering
description: Hoe nepfacturen slachtoffers laten bellen naar een fraudeur en welke signalen en afspraken dit helpen voorkomen.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [E-mail, Telefonie]
tags: [callback-phishing, telefonische aanval, nepfactuur, social engineering, verificatie]
wp: [B1-K1-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij callback-phishing, ook wel telephone-oriented attack delivery (TOAD) genoemd, bevat de mail geen schadelijke link. In plaats daarvan staat er een telefoonnummer in, bijvoorbeeld voor een factuur die je niet verwacht of een abonnement dat automatisch wordt verlengd. Het slachtoffer belt het nummer, spreekt met een 'medewerker' en wordt overgehaald om software te installeren of gegevens door te geven. Omdat er geen link of schadelijke bijlage in de mail staat, laten mailfilters zulke berichten vaak door.

## Signalen in de mail

| Signaal | Waarom het verdacht is |
| :--- | :--- |
| Dringende betaaltermijn | Druk maakt dat je snel belt en niet nadenkt |
| Onbekend factuurnummer of bedrag | Je herkent de transactie niet, dus je belt om opheldering |
| Telefoonnummer dat niet op de website van de leverancier staat | Een echte leverancier gebruikt zijn eigen, openbare contactgegevens |
| Vraag om software te installeren | Voor het corrigeren van een factuur is geen toegang tot je computer nodig |

## Afspraken die helpen

1. Bel nooit het nummer uit de mail. Zoek het contactnummer op van de leverancier zelf.
2. Stuur facturen die je niet kent door naar de financiële afdeling, niet naar de afzender.
3. Installeer nooit software of een hulpprogramma op verzoek van een beller.
4. Geef nooit een code uit een tweestapsverificatie door, ook niet aan iemand die zegt van de helpdesk te zijn.

## Voorbeeld

Een medewerker ontvangt een mail met een factuur van 849 euro en een nummer om bezwaar te maken. Aan de telefoon vraagt de zogenaamde helpdesk om een hulpprogramma te installeren om het bedrag terug te boeken. De juiste reactie is ophangen, de mail melden en de afdeling financiën informeren. Is de software al geïnstalleerd, koppel de computer dan los van het netwerk en bel direct de servicedesk.

## Veelgemaakte fouten

- **Het nummer geloven omdat het in de mail staat**: fraudeurs kunnen een nummer kiezen dat er betrouwbaar uitziet.
- **Een code delen om het gesprek af te ronden**: een verificatiecode geeft de beller toegang tot je account.
- **Het telefoontje niet melden**: als anderen hetzelfde krijgen, kun je ze waarschuwen.

## Controle achteraf

- Controleer of de afdeling financiën weet bij wie ze verdachte facturen kan melden.
- Test met een interne oefenmail of medewerkers het nummer zoeken via de website van de leverancier.
- Controleer of het beleid vastlegt dat software alleen via de servicedesk wordt geïnstalleerd.

---
id: casus-colonial-pipeline-ransomware
title: Casus Colonial Pipeline: wanneer IT-ransomware de operatie stillegt
category: security
subcategory: casussen
description: Verloop van de ransomware-aanval op een Amerikaanse brandstofpijpleiding in 2021, de rol van een VPN-account zonder MFA en de lessen voor beheerders.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [VPN, Multifactorauthenticatie, Ransomware]
tags: [colonial pipeline, ransomware, vpn, mfa, bedrijfscontinuiteit]
wp: [B1-K3-W1]
status: general
source: Colonial Pipeline | https://www.colonialpipeline.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In mei 2021 viel de ransomwaregroep DarkSide het IT-netwerk van Colonial Pipeline aan. Het bedrijf haalde uit voorzorg de brandstofpijpleiding aan de oostkust van de Verenigde Staten uit bedrijf, omdat het niet zeker kon zijn wat de aanvallers in het netwerk hadden gedaan. Het IT-netwerk was niet hetzelfde als de besturing van de pijpleiding, maar de stilstand van de IT had toch directe gevolgen voor de levering. Deze casus laat zien hoe één gelekt wachtwoord zulke gevolgen kan hebben.

## Verloop van de aanval

| Fase | Wat er gebeurde |
| :--- | :--- |
| Toegang | De aanvallers logden in met een VPN-account dat niet meer in gebruik was, maar nog wel actief stond. Het wachtwoord is later teruggevonden in een verzameling gelekte wachtwoorden. |
| Beveiliging | Het VPN-account had geen multifactorauthenticatie (MFA) ingeschakeld. |
| Versleuteling | De aanvallers versleutelden bestanden in het IT-netwerk en lieten een losgeldbrief achter. |
| Reactie | Het bedrijf legde de pijpleiding enkele dagen stil en betaalde circa 4,4 miljoen dollar losgeld in bitcoin. De Amerikaanse justitie haalde later een deel daarvan terug. |

## Lessen voor beheerders

- **Schakel MFA in op elke externe toegang**, ook op accounts die je zelden gebruikt.
- **Schoon verouderde accounts op** en controleer welke VPN-accounts nog actief zijn.
- **Scheid IT en operationele techniek**, zodat een IT-incident niet automatisch de productie stopt.
- **Oefen de noodprocedure** voor het uitschakelen van systemen en het herstellen vanuit back-ups.

## Controle achteraf

- Controleer of elk VPN-account MFA gebruikt en of elk account een eigenaar heeft.
- Zoek naar accounts die langer dan negentig dagen niet zijn gebruikt en besluit wat ermee gebeurt.
- Vraag of de procedure voor het ontkoppelen van IT en operationele techniek in het afgelopen jaar is getest.

---
id: kubernetes-rbac-least-privilege
title: Kubernetes RBAC: least privilege voor gebruikers en serviceaccounts
category: security
subcategory: container- en cloudbeveiliging
description: Roles, ClusterRoles en bindings opzetten en te ruime rechten opsporen met kubectl auth can-i.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, kubectl, RBAC]
tags: [rbac, least privilege, serviceaccount, rolebinding, kubectl auth can-i]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Role-Based Access Control (RBAC) in Kubernetes bepaalt wie welke handeling mag uitvoeren op welke resource. In de praktijk krijgen applicaties vaak meer rechten dan ze nodig hebben, bijvoorbeeld het lezen van alle secrets in een namespace. Dit artikel laat zien hoe je een serviceaccount beperkt tot de rechten die het echt nodig heeft, en hoe je controleert of dat gelukt is.

## Rechten vastleggen

Een Role geldt binnen één namespace. Een ClusterRole is niet aan een namespace gebonden en werkt via een ClusterRoleBinding in het hele cluster. Een RoleBinding koppelt een Role of ClusterRole aan een gebruiker, groep of serviceaccount, binnen één namespace.

```bash
kubectl create serviceaccount webapp --namespace=productie
kubectl create role podlezer --verb=get,list --resource=pods --namespace=productie
kubectl create rolebinding webapp-podlezer --role=podlezer --serviceaccount=productie:webapp --namespace=productie
```

Deze binding geeft het serviceaccount `webapp` alleen leesrechten op pods in de namespace `productie`. Stel in de pod `serviceAccountName: webapp` in. Geef geen ClusterRoleBinding aan `cluster-admin` aan een applicatie.

## Te ruime rechten opsporen

Met `kubectl auth can-i` controleer je wat een gebruiker of serviceaccount mag doen. Voor `--as` heb je zelf het recht tot impersonatie nodig, wat een clusterbeheerder meestal heeft.

```bash
kubectl auth can-i get secrets --namespace productie --as=system:serviceaccount:productie:webapp
kubectl auth can-i --list --namespace productie --as=system:serviceaccount:productie:webapp
kubectl get clusterrolebindings -o wide
```

De eerste opdracht moet `no` teruggeven. Een `yes` betekent dat het serviceaccount secrets kan lezen en de rechten moeten worden ingeperkt.

## Werkwijze

1. Maak voor elke applicatie een eigen serviceaccount in de eigen namespace.
2. Begin met geen rechten en voeg alleen toe wat de applicatie aantoonbaar nodig heeft.
3. Controleer na elke wijziging met `kubectl auth can-i`.
4. Zet het serviceaccount op `automountServiceAccountToken: false` als de pod de API niet hoeft te benaderen.

## Veelgemaakte fouten

- **Het cluster-admin-recht hergebruiken**: één gelekte token geeft dan toegang tot het hele cluster.
- **Wildcards in verbs of resources**: `*` lijkt handig, maar geeft ook toegang tot toekomstige resources.
- **Alleen naar de RoleBinding kijken**: rechten tellen bij elkaar op, dus een ClusterRoleBinding kan extra rechten geven.

## Controle achteraf

- Controleer met `kubectl auth can-i --list` of er naast de standaardregels voor elke aangemelde gebruiker alleen de verwachte resources staan.
- Zoek met `kubectl get rolebindings -n productie -o wide` naar bindings die nog naar verouderde accounts wijzen.
- Verwijder ongebruikte serviceaccounts en controleer dat de applicatie daarna nog werkt.

---
id: kubernetes-auditlogs-inschakelen-lezen
title: Kubernetes-auditlogs inschakelen en lezen
category: security
subcategory: container- en cloudbeveiliging
description: Een auditbeleid opstellen en in de API-serverlogs verdachte acties zoals exec en het lezen van secrets vinden.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, kube-apiserver, kubectl]
tags: [auditlog, audit policy, kube-apiserver, pods exec, secrets]
wp: [P2-K2-W2]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Kubernetes API-server kan elke aanvraag vastleggen in een auditlog. Zonder dat beleid zie je achteraf niet wie een pod heeft geopend of secrets heeft gelezen. Dit artikel toont hoe je een auditbeleid opstelt, hoe je de API-server daarop instelt en hoe je verdachte acties in het log terugvindt.

## Auditbeleid opstellen

Het beleid bepaalt per resource hoeveel er wordt vastgelegd. Regels worden van boven naar beneden gelezen; de eerste passende regel geldt.

```yaml
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
  - level: Request
    resources:
      - group: ""
        resources: ["pods/exec", "pods/attach"]
  - level: Metadata
    resources:
      - group: ""
        resources: ["secrets"]
  - level: Metadata
```

Gebruik voor secrets het niveau `Metadata`. Het niveau `RequestResponse` schrijft de inhoud van het secret naar het log, en dat zou het log zelf gevoelig maken.

## API-server instellen

Bij een cluster dat met kubeadm is opgezet, staat de configuratie op de control-plane-node in `/etc/kubernetes/manifests/kube-apiserver.yaml`. Maak eerst een kopie buiten die map, want de kubelet leest alles wat erin staat. Voeg deze vlaggen toe aan de command-lijst:

```text
--audit-policy-file=/etc/kubernetes/audit-policy.yaml
--audit-log-path=/var/log/kubernetes/audit.log
--audit-log-maxage=30
--audit-log-maxbackup=10
--audit-log-maxsize=100
```

De API-server draait in een container. Koppel daarom het beleidsbestand en de logmap als volume:

```yaml
# onder containers:
    volumeMounts:
      - name: audit-policy
        mountPath: /etc/kubernetes/audit-policy.yaml
        readOnly: true
      - name: audit-log
        mountPath: /var/log/kubernetes
# onder spec:
  volumes:
    - name: audit-policy
      hostPath:
        path: /etc/kubernetes/audit-policy.yaml
        type: File
    - name: audit-log
      hostPath:
        path: /var/log/kubernetes
        type: DirectoryOrCreate
```

Bij beheerde clusters van een cloudaanbieder stel je auditing in via de instellingen van die dienst.

## Verdachte acties zoeken

Het log bevat één JSON-object per regel. Met `grep` vind je de belangrijkste gebeurtenissen:

```bash
grep '"subresource":"exec"' /var/log/kubernetes/audit.log
grep '"resource":"secrets"' /var/log/kubernetes/audit.log | grep -E '"verb":"(get|list|watch)"'
```

Let op `user.username` en `requestReceivedTimestamp`. Eén aanvraag kan meerdere regels opleveren, één per fase. Een `exec` buiten een onderhoudsvenster of door een serviceaccount is een reden om verder te kijken.

## Veelgemaakte fouten

- **Te veel loggen**: een beleid op `RequestResponse` voor alles maakt het log onbruikbaar en vol met gevoelige data.
- **Logrotatie vergeten**: zonder limiet loopt de schijf van de control-plane vol.
- **Het log alleen op de node bewaren**: stuur de logs naar een centraal systeem, zodat een aanvaller ze niet kan wissen.

## Controle achteraf

- Voer `kubectl exec` uit op een testpod en controleer of er een regel met `"subresource":"exec"` in het log staat.
- Lees een secret in een testnamespace en controleer dat de regel de naam bevat, maar niet de waarde.
- Controleer dat de API-server na de wijziging weer start met `kubectl get nodes`.

---
id: casus-lastpass-gelekte-wachtwoordkluis
title: Casus LastPass: lessen uit een gelekte wachtwoordkluis
category: security
subcategory: casussen
description: Hoe de inbraken van 2022 verliepen, welke gegevens buit werden gemaakt en wat dit betekent voor beheerders en gebruikers.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Wachtwoordmanager, Masterwachtwoord, Ontwikkelomgeving]
tags: [lastpass, wachtwoordkluis, masterwachtwoord, versleuteling, incidentrespons]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: LastPass | https://www.lastpass.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een wachtwoordmanager bewaart alle inloggegevens van een gebruiker op één plek. Daarom is een inbraak bij zo'n dienst extra gevoelig. In 2022 meldde LastPass twee incidenten. Het eerste betrof een ontwikkelomgeving, waaruit broncode en technische informatie werden gestolen. Het tweede betrof een kopie van versleutelde kluisgegevens van klanten. Deze casus beschrijft wat er gebeurde en welke lessen beheerders en gebruikers daaruit kunnen trekken.

## Verloop

| Fase | Wat er gebeurde |
| :--- | :--- |
| Eerste inbraak | Een aanvaller misbruikte het account van een ontwikkelaar en kwam zo in de ontwikkelomgeving. |
| Tweede inbraak | De aanvaller besmette de thuiscomputer van een engineer, onderschepte diens inloggegevens en kreeg zo toegang tot cloudopslag met back-ups van klantkluizen. |
| Gevolgen | Gebruikersnamen, wachtwoorden en notities in de kluizen waren versleuteld, maar onder meer websiteadressen en klantgegevens niet. |
| Reactie | Het bedrijf waarschuwde dat zwakke masterwachtwoorden offline geraden kunnen worden en adviseerde in dat geval de opgeslagen wachtwoorden te wijzigen. |

## Lessen voor beheerders

- **Bescherm ontwikkelaarsaccounts** met sterke authenticatie en beperk de rechten tot de omgeving waar iemand werkt.
- **Beheer geheimen apart** van de code. Sleutels die in een repository of op een ontwikkelmachine staan, zijn een zwakke plek.
- **Let op back-ups**: ook versleutelde back-ups zijn gevoelig en moeten net zo goed worden beveiligd.

## Lessen voor gebruikers

- Wijzig de wachtwoorden die in de gelekte kluis stonden, te beginnen bij kritieke diensten. Een nieuw masterwachtwoord beschermt de al gestolen kopie niet.
- Kies voor de toekomst een lang, uniek masterwachtwoord dat je nergens anders gebruikt.
- Controleer in de instellingen het aantal iteraties van de sleutelafleiding en verhoog het waar mogelijk.
- Wees alert op gerichte phishing: de aanvaller kan weten bij welke websites je een account hebt.
- Activeer multifactorauthenticatie op de manager zelf.

## Veelgemaakte fouten

- **Denken dat versleuteling alles beschermt**: wie de kluis heeft, kan een zwak masterwachtwoord ongestoord proberen te raden.
- **Niets wijzigen na een melding**: gestolen wachtwoorden blijven bruikbaar zolang je ze niet wijzigt.

## Controle achteraf

- Controleer of alle beheerders multifactorauthenticatie gebruiken op de wachtwoordmanager en de ontwikkelomgeving.
- Controleer of het aantal iteraties van de masterwachtwoordafleiding op het door de leverancier aanbevolen niveau staat.
- Zoek naar geheimen in de broncode met een scanner en roteer alles wat is gevonden.

---
id: casus-universiteit-maastricht-ransomware
title: Casus Universiteit Maastricht: ransomware-aanval en herstel
category: security
subcategory: casussen
description: Van phishingmail tot versleuteling in 2019 en de lessen die je uit de openbare verslaggeving trekt.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Ransomware, Back-up, Netwerkbeheer]
tags: [ransomware, universiteit, herstel, back-up, bedrijfscontinuiteit]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Universiteit Maastricht | https://www.maastrichtuniversity.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In december 2019 werden de systemen van de Universiteit Maastricht getroffen door ransomware. Bestanden werden versleuteld en diensten zoals e-mail waren daarna niet bruikbaar. Deze casus laat zien dat er weken tussen de eerste besmetting en de versleuteling kunnen zitten, en welke lessen beheerders daaruit kunnen trekken.

## Verloop van de aanval

| Fase | Wat er gebeurde |
| :--- | :--- |
| Toegang | In oktober 2019 openden medewerkers een phishingmail die schadelijke software installeerde. |
| Uitbreiding | De aanvallers verkenden wekenlang het netwerk en kregen beheerdersrechten, mede via een server waarop beveiligingsupdates ontbraken. |
| Versleuteling | Op 23 december 2019 versleutelde de ransomware Clop honderden servers, waaronder ook back-upservers. |
| Herstel | De universiteit betaalde losgeld in bitcoin, liet de aanval onderzoeken door Fox-IT en bracht de diensten in januari gefaseerd weer online. |

## Lessen voor beheerders

- **Installeer updates op alle servers** en volg meldingen van antivirus en monitoring op: tussen toegang en versleuteling is nog in te grijpen.
- **Bescherm beheerdersaccounts** en gebruik ze niet voor dagelijks werk.
- **Segmenteer het netwerk**, zodat een besmet systeem niet direct gedeelde bestandsservers bereikt.
- **Beperk schrijfrechten op gedeelde mappen** tot de gebruikers die ze echt nodig hebben.
- **Bewaar back-ups offline of onveranderbaar**, zodat ransomware ze niet mee kan versleutelen.
- **Oefen het herstel** en meet hoe lang het duurt om een kritieke dienst terug te zetten.

## Controle achteraf

- Controleer of er minstens één back-up bestaat die niet bereikbaar is vanuit het gebruikersnetwerk.
- Test het herstel van één bestandsserver in een testomgeving en noteer de hersteltijd.
- Controleer welke gedeelde mappen schrijfrechten hebben voor alle gebruikers en beperk die.

---
id: casus-moveit-datadiefstal-bestandsoverdracht
title: Casus MOVEit: massale datadiefstal via een kwetsbare bestandsoverdrachtapplicatie
category: security
subcategory: casussen
description: Hoe één kwetsbaarheid in 2023 duizenden organisaties trof en waarom extern bereikbare applicaties extra aandacht nodig hebben.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [MOVEit Transfer, SQL, Webapplicatie]
tags: [moveit, datadiefstal, bestandsoverdracht, zero-day, patchbeheer]
wp: [P2-K2-W1]
status: general
source: Progress Software | https://www.progress.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Eind mei 2023 maakte Progress, de leverancier van MOVEit Transfer, een zero-day-kwetsbaarheid bekend in de webapplicatie van dit systeem voor bestandsoverdracht (CVE-2023-34362). Een SQL-injectie gaf aanvallers toegang tot de database, waarna ze opgeslagen bestanden konden downloaden. De ransomwaregroep Cl0p misbruikte de kwetsbaarheid op grote schaal. Duizenden organisaties kwamen erachter dat hun klantgegevens waren gestolen. Deze casus laat zien waarom een applicatie die van buitenaf bereikbaar is extra aandacht nodig heeft.

## Waarom dit zo groot werd

| Factor | Gevolg |
| :--- | :--- |
| Centrale rol | Veel organisaties gebruikten één MOVEit-server voor uitwisseling met klanten en partners. |
| Snelle exploitatie | Aanvallers misbruikten de kwetsbaarheid al voordat er een patch bestond. |
| Toegang via de applicatie | Versleuteling op schijf hielp niet, omdat de aanvallers de bestanden via de applicatie ophaalden. |
| Lange doorlooptijd | Het duurde weken voordat organisaties hun eigen betrokkenheid vaststelden. |

## Lessen voor beheerders

- **Maak een inventaris** van alle applicaties die vanaf internet bereikbaar zijn, ook die van derden.
- **Patch externe applicaties als eerste** en zoek daarna naar sporen van misbruik. Een patch verwijdert een al geplaatste webshell niet.
- **Beperk de dataretentie**: gegevens die niet meer nodig zijn, kunnen ook niet meer worden gestolen.
- **Monitor uitgaand dataverkeer** en laat grote overdrachten naar onbekende bestemmingen melden.

## Controle achteraf

- Controleer of elke extern bereikbare applicatie in de inventaris staat met een eigenaar en een patchstatus.
- Zoek in de logs van de bestandsoverdracht naar onverwachte downloads van grote aantallen bestanden.
- Controleer of bestanden die ouder zijn dan de bewaartermijn daadwerkelijk worden verwijderd.

---
id: security-champions-beheerteam
title: Security champions: beveiliging verankeren in een beheerteam
category: security
subcategory: governance en compliance
description: Wat een security champion doet, hoe je de rol inricht en hoe die samenwerkt met de securityafdeling.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Threat modelling, Code review, Beheerprocessen]
tags: [security champion, governance, beheerteam, bewustwording, samenwerking]
wp: [B1-K1-W3]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een securityafdeling kan niet bij elk wijzigingsverzoek en elke nieuwe server aanschuiven. Een security champion is een teamlid dat de beveiligingsbelangen van het eigen team bewaakt, zonder dat die persoon de securityafdeling vervangt. Dit artikel beschrijft de taken van een champion, hoe je de rol inricht en hoe die met de securityafdeling samenwerkt.

## Taken van een champion

| Taak | Voorbeeld |
| :--- | :--- |
| Signaleren | Let op nieuwe systemen die zonder beveiligingscheck in productie gaan |
| Vertalen | Leg een beleidsregel uit in begrijpelijke taal voor het eigen team |
| Meehelpen | Doe mee aan een korte risicoanalyse bij een nieuwe dienst |
| Terugkoppelen | Meld terugkerende fouten aan de securityafdeling |

## Inrichten van de rol

1. Kies een teamlid dat interesse heeft en tijd krijgt, bijvoorbeeld één dagdeel per week.
2. Leg de taken en grenzen vast. Een champion beslist niet over uitzonderingen op beleid.
3. Geef een korte opleiding en een vaste contactpersoon bij de securityafdeling.
4. Plan een vast overleg, bijvoorbeeld elke twee weken, om bevindingen te delen.

## Samenwerking met de securityafdeling

De securityafdeling levert de kaders, de tools en de expertise voor zware beoordelingen. De champion levert de nabijheid tot het werk. Maak afspraken over wanneer een wijziging een securityreview vereist, zodat niemand hoeft te raden.

## Veelgemaakte fouten

- **De rol zonder tijd erbij geven**: dan blijft het een bijbaan die bij de eerste drukte vervalt.
- **Een champion als politieagent inzetten**: de rol werkt alleen als het team de champion durft te raadplegen.
- **Geen terugkoppeling**: als bevindingen nergens landen, verdwijnt de motivatie snel.

## Controle achteraf

- Controleer of elk beheerteam een benoemde champion heeft en of de tijdsbesteding is vastgelegd.
- Bekijk na een kwartaal hoeveel wijzigingen met een beveiligingsvraag zijn besproken en welke terugkerende fouten zijn gevonden.
- Vraag de champions of ze weten bij wie ze een beveiligingsvraag stellen.

---
id: data-diodes-air-gapped-netwerken
title: Data-diodes en air-gapped netwerken: eenrichtingsverkeer voor kritieke systemen
category: security
subcategory: netwerkbeveiliging
description: Wanneer volledige scheiding of eenrichtingsverkeer nodig is en welke risico's, zoals USB-overdracht, blijven bestaan.
kind: concept
platform: Netwerkapparatuur
difficulty: gevorderd
tech: [Data-diode, Air-gap, Industriële netwerken]
tags: [data-diode, air-gap, eenrichtingsverkeer, usb, kritieke infrastructuur]
wp: [P2-K1-W1, P2-K2-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij sommige systemen, zoals besturingsnetwerken van productieprocessen, is elke verbinding van buitenaf een risico. Een air-gapped netwerk heeft helemaal geen verbinding met andere netwerken. Een data-diode is een hardwarematig eenrichtingsapparaat dat gegevens alleen in één richting laat passeren. Dit artikel legt uit wanneer je deze oplossingen kiest en welke risico's ze niet wegnemen.

## Keuze tussen de opties

| Optie | Doorlaat | Typisch gebruik |
| :--- | :--- | :--- |
| Air-gap | Niets via het netwerk | Systemen waarbij uitwisseling alleen gecontroleerd via losse media gebeurt |
| Data-diode | Eén richting | Monitoringgegevens naar een hoger netwerk, zonder terugweg |
| Gewone firewall | Beide richtingen, gefilterd | Verbindingen waarbij terugverkeer nodig is |

Een firewallregel die alleen verkeer van A naar B toestaat, is geen data-diode. Een softwarematige regel kan door een fout of aanval worden omzeild. Gebruik een echte data-diode als eenrichtingsverkeer een harde eis is.

## Risico's die blijven bestaan

- **Overdracht via USB**: een stick of een onderhoudslaptop brengt malware naar binnen of gegevens naar buiten, ongeacht de scheiding.
- **De toegestane richting**: een diode houdt de inhoud niet tegen. Malware kan meekomen naar de ontvangende kant en gegevens kunnen met de gewone stroom mee naar buiten.
- **Verbindingen eromheen**: een beheerpoort, modem of draadloze adapter die beide netwerken raakt, maakt de diode zinloos.
- **Gegevensverlies**: de ontvanger kan niets terugmelden. Protocollen zoals TCP werken daarom niet rechtstreeks; meestal staat er aan beide kanten een proxyserver.

## Controle achteraf

1. Controleer fysiek dat al het verkeer tussen de netwerken via de diode loopt en dat de zend- en ontvangstzijde goed zijn aangesloten.
2. Start op een testsysteem aan de zendende zijde `sudo tcpdump -i <interface> -n -Q in` en stuur verkeer vanaf de ontvangende zijde. Er mag niets van de ontvangende zijde binnenkomen. Een mislukte `ping` alleen bewijst niets, want ook een firewall kan die blokkeren.
3. Controleer het USB-beleid op alle systemen die aan het netwerk hangen en leg vast welke media zijn toegestaan.
4. Laat een onafhankelijke partij de opzet periodiek beoordelen op verborgen kanalen.
