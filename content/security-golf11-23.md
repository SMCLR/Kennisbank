---
id: defender-offline-scan-hardnekkige-malware
title: Microsoft Defender Offline-scan inzetten tegen hardnekkige malware
category: security
subcategory: endpointbeveiliging
description: Legt uit wanneer een scan buiten het draaiende Windows nodig is, hoe je de voorwaarden controleert en hoe je het resultaat beoordeelt.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Microsoft Defender, PowerShell, Windows RE]
tags: [defender offline, rootkit, malware verwijderen, windows re, start-mpwdoscan]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Malware die actief is, kan zich verbergen voor een scanner of zijn eigen bestanden vergrendelen. Defender Offline herstart de computer in de herstelomgeving (Windows RE) en scant terwijl de gewone Windows-installatie niet draait.

## Wanneer wel en niet

| Situatie | Keuze |
|---|---|
| Detectie komt na opschonen terug | Offline scan |
| Vermoeden van rootkit of bootkit | Offline scan, daarna herinstallatie overwegen |
| Eenmalig geblokkeerde download | Gewone scan volstaat meestal |
| Forensisch onderzoek is nodig | Eerst bewijs veiligstellen; herstarten wist het geheugen |
| Windows Server | Niet bedoeld voor deze functie |

## Voorwaarden controleren

Voer dit uit in een PowerShell-venster als beheerder.

```powershell
reagentc /info
Get-MpComputerStatus | Select-Object AMRunningMode, AntivirusSignatureLastUpdated
Update-MpSignature
```

Windows RE moet ingeschakeld zijn. Staat het uit, dan probeer je `reagentc /enable`. Zorg bij een BitLocker-schijf dat de herstelsleutel beschikbaar is en sluit een laptop op netvoeding aan.

## Scan starten

De computer herstart vrijwel direct, dus laat de gebruiker eerst alles opslaan.

```powershell
Start-MpWDOScan
```

Zonder PowerShell: Windows-beveiliging > Virus- en bedreigingsbeveiliging > Scanopties > Microsoft Defender Offline-scan > Nu scannen.

## Resultaat beoordelen

Na de scan start Windows weer normaal op. Bekijk de Beveiligingsgeschiedenis en vraag de detecties en gebeurtenissen op.

```powershell
Get-MpThreatDetection | Select-Object InitialDetectionTime, ThreatID, ActionSuccess, Resources
Get-WinEvent -LogName 'Microsoft-Windows-Windows Defender/Operational' -MaxEvents 30 |
  Select-Object TimeCreated, Id, Message
```

Geen melding betekent niet automatisch dat het systeem schoon is. Blijft verdacht gedrag bestaan, installeer dan opnieuw vanaf vertrouwde media.

## Controle achteraf

1. De computer is in Defender Offline opgestart en de Beveiligingsgeschiedenis is na de herstart nagekeken.
2. Een aansluitende volledige scan geeft geen nieuwe detecties.
3. Windows RE en BitLocker-beveiliging staan weer zoals bedoeld (`manage-bde -status`).
4. Detectienaam, pad en uitgevoerde actie staan in het ticket.

---
id: osquery-endpoints-bevragen-sql
title: Endpoints bevragen met osquery: systeeminformatie opvragen met SQL
category: security
subcategory: detectie en monitoring
description: Gebruik SQL-query's in osquery om processen, luisterende poorten en autostartitems op werkplekken en servers te controleren.
kind: reference
platform: Windows, Linux, macOS
difficulty: gemiddeld
tech: [osquery, SQL]
tags: [osquery, endpoint, sql, autostart, luisterende poorten]
wp: [P2-K2-W2]
status: general
source: osquery | https://osquery.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

osquery presenteert het besturingssysteem als databasetabellen. Met dezelfde SQL-vragen controleer je Windows, Linux en macOS, bijvoorbeeld tijdens een onderzoek of als periodieke controle.

## Verkennen

Start de interactieve shell met beheerrechten, anders mis je gegevens van andere gebruikers.

```bash
sudo osqueryi
```

```text
.tables
.schema processes
```

## Handige query's

Processen waarvan het programmabestand niet meer op schijf staat:

```sql
SELECT pid, name, path, cmdline FROM processes WHERE on_disk = 0;
```

Luisterende poorten met het bijbehorende proces:

```sql
SELECT DISTINCT p.name, p.path, l.port, l.protocol, l.address
FROM listening_ports l JOIN processes p USING (pid)
WHERE l.port != 0 AND l.address NOT IN ('127.0.0.1', '::1');
```

Autostart op Windows:

```sql
SELECT name, path, source, username FROM startup_items;
SELECT name, action, path FROM scheduled_tasks WHERE enabled = 1;
```

SSH-sleutels die toegang geven op Linux:

```sql
SELECT u.username, k.algorithm, k.comment, k.key_file
FROM users u JOIN authorized_keys k USING (uid);
```

## Periodiek verzamelen

De daemon `osqueryd` voert geplande query's uit volgens `osquery.conf` en logt standaard de verschillen: toegevoegde en verdwenen regels.

```json
{
  "schedule": {
    "luisterpoorten": {
      "query": "SELECT pid, port, protocol, address FROM listening_ports WHERE port != 0;",
      "interval": 3600
    }
  }
}
```

```bash
sudo osqueryd --config_path=/etc/osquery/osquery.conf --config_check
sudo systemctl restart osqueryd
```

Stuur de resultaten naar je centrale logplatform. osquery verzamelt alleen; het blokkeert of verwijdert niets.

## Aandachtspunten

- Een afwijking is een aanleiding voor onderzoek, geen bewijs van misbruik.
- Autostart en opdrachtregels kunnen persoonsgegevens of geheimen bevatten. Beperk de toegang tot de resultaten.
- Een korte interval met zware query's belast het systeem.

## Controle achteraf

1. De configuratiecontrole geeft geen fouten.
2. Na een testwijziging, zoals een tijdelijke luisterende service, verschijnt een regel in de resultatenlog.
3. De resultaten van elk systeem komen centraal binnen.

---
id: falco-container-runtime-detectie
title: Verdacht gedrag in containers detecteren met Falco
category: security
subcategory: container- en cloudbeveiliging
description: Detecteer tijdens het draaien verdachte acties, zoals een interactieve shell in een container, met eigen Falco-regels.
kind: procedure
platform: Linux, Kubernetes
difficulty: gevorderd
tech: [Falco, Kubernetes, Helm]
tags: [falco, runtime-detectie, containers, ebpf, shell in container]
wp: [P2-K2-W2]
status: general
source: Falco | https://falco.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een image-scan zegt niets over wat een container later doet. Falco volgt systeemaanroepen op de host en geeft een melding wanneer gedrag aan een regel voldoet.

## Installeren op Kubernetes

```bash
helm repo add falcosecurity https://falcosecurity.github.io/charts
helm repo update
helm install falco falcosecurity/falco --namespace falco --create-namespace --set tty=true
kubectl get pods -n falco
```

Falco draait als DaemonSet, dus op elke geschikte node moet een pod actief zijn.

## Eigen regel

Wijzig niet het standaardbestand `falco_rules.yaml`, want updates overschrijven het. Zet eigen regels in `/etc/falco/falco_rules.local.yaml` of, bij Helm, in de waarde `customRules`.

```yaml
- rule: Interactieve shell in productiecontainer
  desc: Een shell met terminal is gestart in een container
  condition: >
    spawned_process and container
    and proc.name in (bash, sh, ash, zsh)
    and proc.tty != 0
  output: Shell in container (gebruiker=%user.name opdracht=%proc.cmdline container=%container.name image=%container.image.repository)
  priority: WARNING
  tags: [container, shell]
```

`spawned_process` en `container` zijn macro's uit de standaardregels. Valideer op een host beide bestanden samen:

```bash
sudo falco -V /etc/falco/falco_rules.yaml -V /etc/falco/falco_rules.local.yaml
```

## Testen

Start in een testnamespace een shell in een bestaande pod en lees de Falco-logs.

```bash
kubectl exec -it <pod> -n <namespace> -- sh
kubectl logs -n falco -l app.kubernetes.io/name=falco -c falco --since=5m
```

## Meldingen opvolgen

| Melding | Eerste vraag |
|---|---|
| Shell in container | Was dit gepland beheer, en door wie? |
| Lezen van gevoelige bestanden | Hoort dit proces daar te komen? |
| Onverwachte uitgaande verbinding | Is de bestemming bekend? |

Stuur meldingen door naar je SIEM of chatkanaal, bijvoorbeeld met Falcosidekick. Falco detecteert, maar blokkeert uit zichzelf niets. Zet uitzonderingen zo smal mogelijk: op image en commando, niet op een hele namespace.

## Controle achteraf

1. Op iedere node draait een Falco-pod zonder herstartlus.
2. De testshell levert een melding met de juiste containernaam op.
3. De melding komt aan in het centrale systeem.
4. Uitzonderingen zijn vastgelegd met reden en eigenaar.

---
id: misp-threat-intelligence-delen-stix-taxii
title: Threat intelligence delen met MISP, STIX en TAXII
category: security
subcategory: threat intelligence
description: Beschrijft hoe een MISP-platform indicatoren verzamelt en uitwisselt en welke rol STIX en TAXII daarbij spelen.
kind: concept
platform: MISP
difficulty: gevorderd
tech: [MISP, STIX 2.1, TAXII 2.1]
tags: [misp, stix, taxii, indicatoren, tlp]
wp: [P2-K2-W2]
status: general
source: MISP Project | https://www.misp-project.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Indicatoren in losse mails raken kwijt en verouderen ongemerkt. Een gedeeld platform legt context, herkomst en deelafspraken vast, zodat je ze automatisch kunt verwerken.

## Drie begrippen

| Begrip | Wat het is |
|---|---|
| MISP | Open-sourceplatform om dreigingsinformatie op te slaan, te verrijken en te delen |
| STIX | Gestandaardiseerd formaat (in 2.1: JSON-objecten) om dreigingsinformatie te beschrijven |
| TAXII | Protocol over HTTPS om die informatie via collecties uit te wisselen |

## Opbouw in MISP

- Een event bundelt een incident of campagne.
- Attributen zijn de losse waarden: domein, IP-adres, hash, URL.
- De vlag `to_ids` geeft aan of een waarde geschikt is voor detectie.
- Tags zoals `tlp:amber` leggen vast met wie je mag delen.
- Het distributieniveau (alleen eigen organisatie, community, verbonden communities, alle of een sharing group) bepaalt waar het event heen gaat.

MISP-servers wisselen onderling uit via synchronisatie (pull en push) en kunnen externe feeds inlezen. Voor TAXII gebruik je een TAXII-server of koppelcomponent; controleer wat jouw versie ondersteunt.

## Een STIX-indicator

```json
{
  "type": "indicator",
  "spec_version": "2.1",
  "id": "indicator--6b0c2a1e-3f4d-4c8a-9a2b-1d5e7f9a0b3c",
  "created": "2026-12-01T09:00:00.000Z",
  "modified": "2026-12-01T09:00:00.000Z",
  "pattern": "[domain-name:value = 'kwaad.example']",
  "pattern_type": "stix",
  "valid_from": "2026-12-01T09:00:00Z"
}
```

## Exporteren via de API

```bash
curl -s https://misp.example.org/events/restSearch \
  -H "Authorization: <api-sleutel>" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{"returnFormat":"stix2","tags":["tlp:green"],"published":true,"last":"7d"}'
```

## Aandachtspunten

- Blokkeer niet blind: gedeelde IP-adressen en publieke diensten veroorzaken valse treffers. Gebruik de warninglists van MISP.
- Geef indicatoren een houdbaarheid.
- Deel geen persoonsgegevens of interne details zonder grondslag en controle.
- Geef de API-account alleen de rechten die nodig zijn en bewaar de sleutel buiten scripts.

## Controle achteraf

1. De export bevat alleen events met de bedoelde TLP-tag.
2. De ontvangende tool leest de indicatoren zonder fouten in.
3. Een testindicator geeft een detectie en wordt daarna weer verwijderd.

---
id: ncsc-beveiligingsadviezen-lezen-kans-schade
title: Beveiligingsadviezen van het NCSC lezen: kans- en schade-inschaling
category: security
subcategory: kwetsbaarheidsbeheer
description: Leer de inschaling van een NCSC-advies lezen en vertaal die naar een prioriteit en acties in je eigen omgeving.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [NCSC-beveiligingsadviezen, CSAF]
tags: [ncsc, beveiligingsadvies, kans en schade, prioriteren, patchen]
wp: [P2-K2-W1]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het NCSC publiceert adviezen over kwetsbaarheden. De inschaling helpt bij prioriteren, maar weet niet hoe jouw netwerk eruitziet. Die vertaling maak je zelf.

## De inschaling

Elk advies krijgt twee letters, elk H (hoog), M (midden) of L (laag). De eerste staat voor de kans op misbruik, de tweede voor de schade bij misbruik.

| Inschaling | Betekenis | Voorbeeld van een eigen werkafspraak |
|---|---|---|
| H/H | Grote kans, grote schade | Direct beoordelen en maatregel nemen |
| H/M of M/H | Een van beide hoog | Binnen enkele dagen |
| M/M | Gemiddeld | Eerstvolgende patchronde |
| M/L, L/M, L/L | Beperkt | Regulier onderhoud |

De termijnen in de laatste kolom zijn voorbeelden; leg je eigen termijnen vast in het patchbeleid.

## Opbouw van een advies

- Kenmerk en versienummer: een hogere versie betekent nieuwe informatie, soms een hogere inschaling.
- Betrokken producten en versies.
- Beschrijving en CVE-nummers.
- Mogelijke oplossingen of tijdelijke maatregelen van de leverancier.

De adviezen zijn ook in het machineleesbare CSAF-formaat beschikbaar.

## Van advies naar actie

1. Controleer in de inventarisatie of je het product en de versie gebruikt.
2. Bepaal de blootstelling: vanaf internet bereikbaar, alleen intern of alleen lokaal.
3. Weeg het belang van het systeem en de gegevens.
4. Pas de prioriteit aan: een H/H-product dat je niet gebruikt vraagt geen actie, een M/H op de VPN-gateway juist veel.
5. Patch, of neem de tijdelijke maatregel en plan de definitieve oplossing.
6. Bij actief misbruik: controleer ook op sporen van inbraak. Patchen verwijdert een aanvaller niet.

## Ticketsjabloon

```text
Advies:        NCSC-<jaar>-<nummer> versie <x.yy>
Inschaling:    <kans>/<schade>
Geraakt:       <systemen of geen>
Blootstelling: <internet, intern, lokaal>
Actie:         <patch of mitigatie>
Deadline:      <datum>
```

## Controle achteraf

1. Elk relevant advies heeft een besluit met reden, ook als het besluit geen actie is.
2. De versie op de systemen is na het patchen gecontroleerd.
3. Tijdelijke maatregelen staan op de actielijst met een einddatum.
4. Nieuwe versies van het advies worden opnieuw beoordeeld.

---
id: dga-nieuw-geregistreerde-domeinen-dnslogs
title: DGA-domeinen en nieuw geregistreerde domeinen herkennen in DNS-logs
category: security
subcategory: detectie en monitoring
description: Herken algoritmisch gegenereerde en zeer jonge domeinen in DNS-verkeer en onderzoek welke client erachter zit.
kind: troubleshooting
platform: Windows, Linux, DNS-logs
difficulty: gevorderd
tech: [Python, Sysmon, RDAP]
tags: [dga, dns-logs, nxdomain, entropie, nieuw geregistreerd domein]
wp: [P2-K2-W2]
status: general
source: MITRE ATT&CK | https://attack.mitre.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Malware met een domain generation algorithm (DGA) berekent steeds nieuwe domeinnamen om de besturingsserver te vinden. Vaste blokkadelijsten lopen dan achter. In DNS-logs is het patroon vaak wel zichtbaar.

## Kenmerken

| Signaal | Mogelijke valse treffer |
|---|---|
| Veel NXDOMAIN-antwoorden van een client in korte tijd | Verkeerde zoeksuffix, browsercontroles |
| Lange, willekeurig ogende labels | CDN's, cloudhostnamen, antivirusopvragingen |
| Veel cijfers of weinig klinkers | Technische hostnamen |
| Domein pas kort geregistreerd | Legitieme nieuwe campagne of dienst |

Geen enkel signaal is op zichzelf bewijs. Combineer ze. DGA's die woorden aan elkaar plakken, ontwijken de entropiecontrole.

## Entropie berekenen

Het script leest een CSV met de kolommen `client`, `query` en `rcode`.

```python
import collections, csv, math

def entropie(s):
    n = len(s)
    return -sum(c / n * math.log2(c / n) for c in collections.Counter(s).values())

nx = collections.defaultdict(set)
with open("dns.csv", newline="") as f:
    for r in csv.DictReader(f):
        delen = r["query"].rstrip(".").lower().split(".")
        if r["rcode"] == "NXDOMAIN" and len(delen) >= 2:
            label = delen[-2]
            if len(label) >= 12 and entropie(label) > 3.5:
                nx[r["client"]].add(r["query"])

for client, namen in sorted(nx.items(), key=lambda x: -len(x[1])):
    print(client, len(namen), list(namen)[:5])
```

De drempels zijn startwaarden. Het script neemt het voorlaatste label, wat bij uitgangen als `co.uk` niet klopt.

## Leeftijd van een domein

```bash
curl -sL https://rdap.org/domain/example.com | jq '.events[] | select(.eventAction=="registration")'
```

Niet elk register geeft een registratiedatum. Een externe opvraging verraadt welk domein je onderzoekt.

## Het proces achter de vraag

Met Sysmon logt gebeurtenis 22 de DNS-vraag met het programma.

```powershell
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Sysmon/Operational'; Id=22} -MaxEvents 200 |
  Where-Object Message -Match '<domein>' | Format-List TimeCreated, Message
```

## Aanpak bij een treffer

1. Bepaal client, tijdvak en proces.
2. Controleer of een van de namen wel een antwoord kreeg en of er verbinding volgde.
3. Isoleer bij een sterk vermoeden en blokkeer via DNS-filtering.

## Controle achteraf

1. Na de maatregel stopt de reeks vragen van die client.
2. Bekende valse treffers staan gedocumenteerd op een uitzonderingslijst.
3. Andere clients zijn op dezelfde domeinen doorzocht.

---
id: kerckhoffs-geen-eigen-cryptografie
title: Het principe van Kerckhoffs: waarom je geen eigen versleuteling bouwt
category: security
subcategory: cryptografie
description: Legt uit waarom de veiligheid van de sleutel moet afhangen en niet van een geheim algoritme, en wat je in plaats van eigen crypto gebruikt.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Python cryptography, AES-GCM, Argon2]
tags: [kerckhoffs, cryptografie, eigen crypto, aes-gcm, sleutelbeheer]
wp: [B1-K1-W2]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Auguste Kerckhoffs formuleerde in 1883 het uitgangspunt dat een versleutelsysteem veilig moet blijven wanneer de tegenstander alles ervan kent, behalve de sleutel.

## Waarom het algoritme openbaar mag zijn

- Een algoritme zit in software en apparaten en lekt vroeg of laat uit.
- Een gelekte sleutel vervang je snel; een gelekt algoritme betekent alles herbouwen.
- Openbare algoritmen zoals AES zijn jarenlang door veel onderzoekers aangevallen. Een eigen vondst niet.

## Typische fouten bij zelfbouw

| Aanpak | Probleem |
|---|---|
| XOR met een herhaald wachtwoord | Patronen verraden sleutel en tekst |
| Base64 als versleuteling | Alleen codering, iedereen draait het terug |
| AES in ECB-modus | Gelijke blokken blijven herkenbaar |
| Hergebruikte nonce bij GCM | Vertrouwelijkheid en integriteit gaan verloren |
| Versleutelen zonder integriteitscontrole | Aanvaller kan de inhoud manipuleren |
| Wachtwoorden met een snelle hash | Snel te raden |

Ook een goed algoritme kun je dus verkeerd toepassen.

## Wat je wel doet

| Doel | Gebruik |
|---|---|
| Verkeer beveiligen | TLS 1.2 of 1.3 uit het platform |
| Schijf versleutelen | BitLocker of LUKS |
| Gegevens in een applicatie | Een onderhouden bibliotheek met geauthenticeerde versleuteling |
| Wachtwoorden opslaan | Argon2id, scrypt of bcrypt |

Voorbeeld met de Python-bibliotheek `cryptography`:

```python
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

sleutel = AESGCM.generate_key(bit_length=256)
aes = AESGCM(sleutel)
nonce = os.urandom(12)  # nieuw voor elk bericht
versleuteld = aes.encrypt(nonce, b"vertrouwelijke tekst", b"dossier-42")
print(aes.decrypt(nonce, versleuteld, b"dossier-42"))
```

De nonce mag bij de versleutelde gegevens staan. De sleutel niet: bewaar die in een secretmanager, HSM of de sleutelopslag van het platform, nooit in de broncode.

## Vragen bij een beoordeling

- Welke bibliotheek en modus worden gebruikt?
- Waar staat de sleutel en wie kan erbij?
- Hoe wissel je de sleutel of het algoritme?

Een leverancier die zijn geheime, eigen algoritme als pluspunt noemt, verdient extra vragen.

## Controle achteraf

1. Er is geen eigen versleutel- of hashroutine in de code.
2. Een gewijzigde byte in de versleutelde gegevens geeft een fout bij ontsleutelen.
3. Sleutels staan niet in de repository of in logbestanden.

---
id: leveranciersincident-impact-bepalen-opvolgen
title: Een beveiligingsincident bij een leverancier: impact bepalen en opvolgen
category: security
subcategory: incidentrespons
description: Stappenplan om na een hack bij een leverancier de koppelingen te vinden, de juiste vragen te stellen en risico's te beperken.
kind: procedure
platform: Microsoft Entra ID, platformonafhankelijk
difficulty: gemiddeld
tech: [Microsoft Graph PowerShell, Microsoft Entra ID]
tags: [leverancier, ketenaanval, incidentrespons, toegang intrekken, verwerker]
wp: [P2-K2-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Meldt een leverancier een inbraak, dan wil je snel weten of de aanvaller bij jouw gegevens of systemen kon. Wacht niet op het eindrapport.

## Koppelingen in kaart brengen

- Accounts van medewerkers van de leverancier.
- VPN, beheer op afstand en agents op jullie systemen.
- API-sleutels, serviceaccounts en app-registraties.
- Software of updates die de leverancier levert.
- Gegevens die de leverancier voor jullie verwerkt.

In Entra ID zoek je de bedrijfsapp en de verleende rechten op:

```powershell
Connect-MgGraph -Scopes 'Application.Read.All','Directory.Read.All'
Get-MgServicePrincipal -Filter "startswith(displayName,'<leverancier>')" |
  Select-Object Id, DisplayName, AccountEnabled
Get-MgOauth2PermissionGrant -Filter "clientId eq '<object-id>'"
```

Dit toont gedelegeerde rechten; controleer toepassingsrechten ook in het beheercentrum.

## Vragen aan de leverancier

1. Wat is er gebeurd, wanneer begon het en wanneer is het ontdekt?
2. Welke systemen, accounts en klantgegevens zijn geraakt?
3. Zijn onze sleutels, wachtwoorden of verbindingen buitgemaakt?
4. Is software of een updatekanaal aangepast?
5. Welke indicatoren (IP-adressen, hashes, accounts) kunnen jullie delen?
6. Is de aanvaller verwijderd en hoe is dat vastgesteld?
7. Wanneer volgt de volgende update?

## Maatregelen

| Risico | Maatregel |
|---|---|
| Toegang via accounts of VPN | Uitschakelen tot herstel is aangetoond |
| Gelekte sleutels of wachtwoorden | Vervangen en oude intrekken |
| Verdachte app | Aanmelden van de service principal blokkeren |
| Besmette update | Uitrol stoppen, systemen onderzoeken |

Blokkeren kan met `Update-MgServicePrincipal -ServicePrincipalId <object-id> -AccountEnabled:$false`. Hiervoor zijn schrijfrechten nodig, de koppeling stopt en al uitgegeven tokens kunnen nog tot hun verloop werken. Stem dit af met de proceseigenaar.

## Juridisch

Zijn er persoonsgegevens betrokken, betrek dan direct de privacyfunctionaris. Een verwerker moet de verantwoordelijke zonder onredelijke vertraging informeren; de meldtermijn van 72 uur bij de Autoriteit Persoonsgegevens ligt bij de verantwoordelijke.

## Controle achteraf

1. Elke koppeling is beoordeeld en het besluit is vastgelegd.
2. Logs sinds het begin van het incident zijn doorzocht op de indicatoren.
3. Oude sleutels werken aantoonbaar niet meer.
4. Toegang is pas hersteld na schriftelijke bevestiging en eigen controle.

---
id: gestolen-gegevens-leksite-beoordelen-reageren
title: Gestolen bedrijfsgegevens op een leksite: beoordelen en reageren
category: security
subcategory: incidentrespons
description: Wat je doet wanneer een criminele publicatiesite beweert gegevens van je organisatie te hebben of ze daar aanbiedt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [SIEM, incidentresponsplan]
tags: [leksite, datalek, afpersing, exfiltratie, crisisteam]
wp: [P2-K2-W2]
status: general
source: Autoriteit Persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Criminelen zetten slachtoffers op een leksite om druk te zetten. Een vermelding is een serieus signaal, maar nog geen bewijs van wat er is buitgemaakt.

## Eerste uren

1. Start het incidentproces en roep het crisisteam bijeen: IT, directie, privacy, juridisch en communicatie.
2. Leg vast wie de vermelding zag, wanneer en waar, met schermafbeeldingen.
3. Neem geen contact op met de afpersers en download geen bestanden op eigen houtje. Laat dit aan een incidentresponspartij over.
4. Bewaar logs voordat ze verlopen.
5. Ga ervan uit dat de aanvaller nog binnen kan zijn en gebruik een apart communicatiekanaal.

## Beoordelen

| Vraag | Waar je kijkt |
|---|---|
| Zijn de voorbeelden echt en van ons? | Bestandsnamen, documentinhoud, eigenaar van de gegevens |
| Is het oud of nieuw? | Datums, eerdere incidenten, leverancierslekken |
| Hoe zijn de gegevens weggehaald? | Grote uploads in firewall-, proxy- en cloududitlogs |
| Welke gegevens en van wie? | Gegevensregister, mappenstructuur, rechten |
| Staan er inloggegevens of sleutels bij? | Configuratiebestanden, scripts, wachtwoordlijsten |

## Reageren

- Sluit de toegangsweg en trek sessies, sleutels en wachtwoorden in die in de data kunnen staan.
- Beoordeel de AVG-meldplicht. De termijn van 72 uur loopt vanaf het moment dat je kennis hebt van een datalek; je mag de melding later aanvullen.
- Informeer betrokkenen als het risico voor hen hoog is, met concreet advies.
- Doe aangifte bij de politie.
- Waarschuw medewerkers en relaties voor gerichte phishing en valse facturen.
- Bereid een feitelijke verklaring voor; beweer niets wat nog niet vaststaat.

Betalen geeft geen garantie dat gegevens worden verwijderd of niet verder worden verkocht.

## Logboek

```text
Tijd:        <datum en uur>
Waarneming:  <wat is gezien>
Bron:        <wie of welk systeem>
Besluit:     <actie en reden>
Besloten door: <rol>
```

## Controle achteraf

1. De exfiltratieroute is vastgesteld of expliciet als onbekend vastgelegd.
2. Ingetrokken sleutels en sessies zijn getest.
3. Meldingen aan toezichthouder en betrokkenen zijn gedocumenteerd, ook het besluit om niet te melden.
4. Monitoring op nieuwe publicaties en misbruik is belegd.

---
id: trackingpixels-externe-inhoud-email
title: Trackingpixels en externe inhoud in e-mail: risico's en blokkeren
category: security
subcategory: e-mailbeveiliging
description: Legt uit wat een afzender leert uit geladen afbeeldingen en hoe je het automatisch ophalen van externe inhoud beperkt.
kind: procedure
platform: Outlook, Gmail, Apple Mail, Thunderbird
difficulty: beginner
tech: [Outlook, Python, Groepsbeleid]
tags: [trackingpixel, externe afbeeldingen, privacy, e-mail, outlook]
wp: [P2-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een trackingpixel is een vaak onzichtbare afbeelding van 1x1 pixel met een unieke URL. Zodra de mailclient die ophaalt, ziet de server van de afzender dat jouw bericht is geopend.

## Wat de afzender kan leren

| Gegeven | Gebruik bij misbruik |
|---|---|
| Tijdstip en aantal keren openen | Vaststellen dat het adres actief is |
| IP-adres | Globale locatie of bedrijfsnetwerk |
| User-agent | Aanwijzing voor client en besturingssysteem |

Een mailprovider of privacyfunctie die afbeeldingen via een eigen proxy ophaalt, verbergt een deel hiervan. Links met unieke codes registreren daarnaast elke klik.

## Instellingen per client

- Klassieke Outlook: Bestand > Opties > Vertrouwenscentrum > Instellingen voor het Vertrouwenscentrum > Automatisch downloaden. Zet het automatisch downloaden van afbeeldingen in HTML-berichten uit.
- Gmail op het web: Instellingen > Algemeen > Afbeeldingen > vragen voordat externe afbeeldingen worden weergegeven.
- Apple Mail: schakel de privacybescherming voor Mail-activiteit in.
- Thunderbird: externe inhoud wordt standaard geblokkeerd; houd dat zo.

Voor beheerde Outlook-clients leg je dit vast met de Office-beheersjablonen, onder Gebruikersconfiguratie bij Microsoft Outlook 2016 > Beveiliging > instellingen voor automatisch downloaden van afbeeldingen. Controleer de exacte namen in jouw ADMX-versie.

## Een bericht onderzoeken

Dit script toont externe afbeeldingen in een opgeslagen `.eml`-bestand zonder ze op te halen.

```python
import email, sys
from email import policy
from html.parser import HTMLParser

class Zoeker(HTMLParser):
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        src = a.get("src") or ""
        if tag == "img" and src.startswith(("http:", "https:")):
            print(a.get("width"), a.get("height"), src)

with open(sys.argv[1], "rb") as f:
    bericht = email.message_from_binary_file(f, policy=policy.default)
for deel in bericht.walk():
    if deel.get_content_type() == "text/html":
        Zoeker().feed(deel.get_content())
```

Ook achtergrondafbeeldingen via CSS kunnen volgen; die ziet dit script niet. Open gevonden URL's niet in een browser.

## Gebruikersadvies

Download afbeeldingen alleen bij afzenders die je verwacht, en nooit bij verdachte berichten. Meld die volgens de interne procedure.

## Controle achteraf

1. Een testbericht met een externe afbeelding toont een blokkade in de client.
2. In de log van een eigen testserver komt zonder toestemming geen verzoek binnen.
3. Het beleid is op een beheerde werkplek toegepast (`gpresult /r`).
