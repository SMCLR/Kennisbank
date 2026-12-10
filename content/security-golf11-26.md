---
id: schaduwkopieen-forensisch-onderzoek
title: Schaduwkopieën (VSS) benutten bij forensisch onderzoek
category: security
subcategory: forensisch onderzoek
description: Eerdere versies van bestanden en logboeken terugvinden in Volume Shadow Copies zonder het bewijsmateriaal te veranderen.
kind: procedure
platform: Windows en Linux
difficulty: gevorderd
tech: [VSS, PowerShell, libvshadow]
tags: [forensics, vss, schaduwkopie, evtx, bewijs]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een aanvaller kan logboeken wissen of bestanden aanpassen, terwijl een oudere schaduwkopie nog de vorige toestand bevat. Door die momentopnamen te vergelijken met de huidige schijf zie je wat er verdwenen of veranderd is.

## Uitgangspunt

Werk bij voorkeur op een forensische kopie (image) van de schijf. Moet het op het draaiende systeem, doe dit dan na het veiligstellen van het geheugen, leg elke handeling vast en schrijf de resultaten naar een externe schijf. Verwijder of maak geen schaduwkopieën tijdens het onderzoek.

## Op een draaiend Windows-systeem

Open PowerShell als administrator en inventariseer de momentopnamen:

```powershell
Get-CimInstance Win32_ShadowCopy |
    Sort-Object InstallDate |
    Select-Object InstallDate, VolumeName, DeviceObject
```

Koppel een kopie aan een map. De afsluitende backslash achter het apparaatpad is verplicht. Het volgnummer neem je over uit de uitvoer hierboven.

```powershell
cmd /c mklink /d C:\vss1 \\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy1\
Copy-Item C:\vss1\Windows\System32\winevt\Logs\Security.evtx E:\zaak\vss1-Security.evtx
Get-FileHash E:\zaak\vss1-Security.evtx -Algorithm SHA256
cmd /c rmdir C:\vss1
```

De opdracht `rmdir` verwijdert hier alleen de koppeling, niet de schaduwkopie.

## Op een image onder Linux

Met libvshadow lees je schaduwkopieën uit een ruwe image. De offset is het begin van de NTFS-partitie in bytes.

```bash
sudo vshadowinfo -o <offset> schijf.raw
sudo mkdir -p /mnt/vss /mnt/vss1
sudo vshadowmount -o <offset> schijf.raw /mnt/vss
sudo mount -o ro,loop,show_sys_files /mnt/vss/vss1 /mnt/vss1
```

## Wat je vergelijkt

| Onderdeel | Locatie | Vraag |
|---|---|---|
| Gebeurtenislogboeken | `Windows\System32\winevt\Logs` | Staan er oudere gebeurtenissen die nu ontbreken? |
| Registerhives | `Windows\System32\config` | Welke services of sleutels zijn toegevoegd? |
| Geplande taken | `Windows\System32\Tasks` | Wanneer verscheen een taak voor het eerst? |
| Gebruikersmappen | `Users` | Welke bestanden zijn gewijzigd of verwijderd? |

Houd rekening met beperkingen: schaduwkopieën zijn geen volledig archief, oude kopieën worden overschreven en ransomware wist ze vaak.

## Controle achteraf

- Van elk veiliggesteld bestand zijn herkomst, datum van de kopie en SHA256-hash genoteerd.
- Tijdelijke koppelingen zijn verwijderd en images zijn losgekoppeld.
- Een steekproef van gevonden gebeurtenissen is te openen met `Get-WinEvent -Path`.

---
id: long-tail-analyse-stacking-hunting
title: Long-tail-analyse (stacking): zeldzame afwijkingen vinden in grote hoeveelheden data
category: security
subcategory: threat hunting
description: Door waarden over veel machines te tellen en oplopend te sorteren komen zeldzame processen, services en taken boven water.
kind: procedure
platform: Windows en Linux
difficulty: gemiddeld
tech: [PowerShell, Bash]
tags: [threat hunting, stacking, long-tail, processen, anomalie]
wp: [P2-K2-W2]
status: general
source: MITRE ATT&CK | https://attack.mitre.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op beheerde werkplekken draait grotendeels dezelfde software. Wat op honderden machines voorkomt is meestal normaal; iets dat maar op een of twee machines staat verdient aandacht. Die dunne staart van de verdeling onderzoek je.

## Werkwijze

1. Kies een gegevenssoort en een groep vergelijkbare systemen (bijvoorbeeld alleen kantoorlaptops).
2. Verzamel dezelfde velden van elke machine.
3. Normaliseer waarden die per gebruiker of versie verschillen.
4. Tel op hoeveel unieke machines elke waarde voorkomt.
5. Sorteer oplopend en onderzoek de zeldzaamste waarden.

## Processen verzamelen met PowerShell

```powershell
$hosts = Get-Content .\hosts.txt
$data = Invoke-Command -ComputerName $hosts -ScriptBlock {
    Get-Process | Where-Object Path | Select-Object Name, Path
}

$data |
    Group-Object { $_.Path -replace '^C:\\Users\\[^\\]+', 'C:\Users\_' } |
    ForEach-Object {
        $machines = @($_.Group.PSComputerName | Sort-Object -Unique)
        [pscustomobject]@{
            Aantal   = $machines.Count
            Pad      = $_.Name
            Machines = $machines -join ', '
        }
    } |
    Sort-Object Aantal |
    Select-Object -First 25
```

## Tellen in een geëxporteerd bestand

Heb je een tabgescheiden export met per regel `machine` en `waarde`, dan werkt dit:

```bash
sort -u export.tsv | cut -f2 | sort | uniq -c | sort -n | head -25
```

De eerste `sort -u` zorgt dat een waarde per machine maar een keer meetelt.

## Geschikte gegevens en signalen

| Gegevens | Verdacht bij zeldzaamheid |
|---|---|
| Processen en paden | Uitvoerbaar bestand in `AppData`, `Temp` of `ProgramData` |
| Services | Willekeurige naam, pad naar een scriptinterpreter |
| Geplande taken | Taak die PowerShell met gecodeerde opdracht start |
| Uitgaande domeinen | Domein dat maar een enkele client benadert |
| Ouder-kindprocessen | Office-programma dat een shell start |

## Beperkingen

Zeldzaam is niet hetzelfde als kwaadaardig: beheertools en software van een enkele afdeling vallen ook op. Omgekeerd valt malware die op alle machines staat juist niet op. `Get-Process` is bovendien een momentopname; processen die kort draaien vind je beter in procesaanmaaklogging (event 4688 of Sysmon event 1).

## Controle achteraf

- Het aantal machines dat gegevens terugstuurde is vergeleken met de lijst; ontbrekende hosts zijn opgevolgd.
- Elke uitschieter is verklaard (pad, handtekening, hash) of doorgezet als incident.
- Bekende goede waarden staan in een uitsluitlijst met reden, zodat de volgende ronde sneller gaat.

---
id: owasp-samm-softwarebeveiliging-volwassenheid
title: OWASP SAMM: de volwassenheid van softwarebeveiliging meten
category: security
subcategory: governance
description: Met OWASP SAMM meet een team hoe volwassen zijn beveiligingspraktijken zijn en plant het verbeteringen in haalbare stappen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [OWASP SAMM]
tags: [samm, owasp, volwassenheid, governance, ssdlc]
wp: [B1-K1-W2]
status: general
source: OWASP SAMM | https://owaspsamm.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een team dat zegt veilig te ontwikkelen kan dat zelden onderbouwen. OWASP SAMM (Software Assurance Maturity Model) geeft een vaste meetlat, zodat je ziet waar je staat, kiest wat je verbetert en later kunt aantonen dat het beter is geworden.

## Opbouw van het model

SAMM versie 2 kent vijf bedrijfsfuncties met elk drie beveiligingspraktijken.

| Functie | Praktijken |
|---|---|
| Governance | Strategy and Metrics, Policy and Compliance, Education and Guidance |
| Design | Threat Assessment, Security Requirements, Security Architecture |
| Implementation | Secure Build, Secure Deployment, Defect Management |
| Verification | Architecture Assessment, Requirements-driven Testing, Security Testing |
| Operations | Incident Management, Environment Management, Operational Management |

Elke praktijk heeft twee stromen (A en B) en drie volwassenheidsniveaus. Niveau 1 is een eerste, vaak ad-hoc invulling; niveau 3 is een beheerste en geoptimaliseerde werkwijze.

## Meten

1. Bepaal de scope: een team, een applicatie of de hele organisatie.
2. Beantwoord de vragen per praktijk samen met ontwikkelaars, beheer en security.
3. Vraag bij elk antwoord om bewijs, zoals een pipelinestap, ticket of document.
4. Bereken per praktijk de score tussen 0 en 3 met de toolbox van het project.
5. Noteer de datum en de aannames, zodat een volgende meting vergelijkbaar is.

## Stap voor stap verbeteren

Niveau 3 overal is geen doel op zich. Stel per praktijk een streefscore vast op basis van risico: een openbare webwinkel stelt andere eisen dan een intern hulpmiddel.

| Praktijk | Nu | Doel | Eerste actie |
|---|---|---|---|
| Secure Build | 0,5 | 1,5 | Afhankelijkheden scannen in de pipeline |
| Defect Management | 0,75 | 1,5 | Beveiligingsbevindingen met prioriteit in de backlog |
| Education and Guidance | 0,25 | 1 | Korte training en een codeerrichtlijn |

De waarden hierboven zijn een voorbeeld. Kies per kwartaal enkele acties met een eigenaar en een meetbaar resultaat.

## Valkuilen

- Zelfbeoordeling zonder bewijs levert te hoge scores op.
- Een score vergelijken tussen teams met een andere scope zegt weinig.
- Alleen tools aanschaffen verhoogt de volwassenheid niet als niemand de uitkomsten opvolgt.

## Controle achteraf

- Elke score is met bewijs onderbouwd en door het team herkend.
- Per streefscore staat er een actie met eigenaar en termijn.
- Er is een datum gepland voor een hermeting, bijvoorbeeld over zes of twaalf maanden.

---
id: kube-bench-kubernetes-cis-toetsen
title: Een Kubernetes-cluster toetsen aan de CIS-benchmark met kube-bench
category: security
subcategory: container- en cloudbeveiliging
description: Kube-bench draaien, de uitkomsten lezen en de bevindingen op volgorde van risico oplossen.
kind: procedure
platform: Kubernetes op Linux
difficulty: gevorderd
tech: [kube-bench, Kubernetes, jq]
tags: [kubernetes, cis, benchmark, hardening, kube-bench]
wp: [B1-K2-W2]
status: general
source: kube-bench | https://github.com/aquasecurity/kube-bench | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kube-bench controleert of de configuratie van een cluster overeenkomt met de CIS Kubernetes Benchmark. Zo vind je zwakke instellingen van onder andere de API-server, etcd en kubelet.

## Draaien als Job

Gebruik het bestand `job.yaml` uit de officiële repository. Lees het eerst: de Job krijgt toegang tot processen en mappen van de node.

```bash
kubectl apply -f job.yaml
kubectl wait --for=condition=complete job/kube-bench --timeout=120s
kubectl logs job/kube-bench > kube-bench.txt
kubectl delete -f job.yaml
```

Een Job draait op een enkele node. Herhaal de meting voor elk type node. Voor beheerde diensten bevat de repository aparte bestanden voor onder meer AKS, EKS en GKE; de control plane kun je daar niet zelf controleren.

## Rechtstreeks op een node

```bash
sudo kube-bench run --targets node
sudo kube-bench run --targets node --json > node.json
jq -r '.Controls[].tests[].results[] | select(.status=="FAIL") | "\(.test_number) \(.test_desc)"' node.json
```

## Uitkomsten lezen

| Status | Betekenis | Actie |
|---|---|---|
| PASS | Voldoet aan de controle | Vastleggen |
| FAIL | Voldoet niet | Beoordelen en herstellen |
| WARN | Handmatig controleren of niet automatisch vast te stellen | Zelf nakijken |
| INFO | Alleen informatie | Ter kennisname |

Onder elke sectie staat bij `Remediations` hoe je een punt oplost.

## Prioriteren

1. Toegang zonder inloggen: anonieme toegang tot de kubelet of autorisatie op `AlwaysAllow`.
2. Onbeschermde gegevens: etcd zonder TLS of clientcertificaten.
3. Te ruime rechten in RBAC en bevoorrechte pods.
4. Auditlogging en bestandsrechten.

Voorbeeld voor de kubelet in `/var/lib/kubelet/config.yaml` (pad kan per distributie verschillen). Pas deze bestaande sleutels aan en voeg ze niet dubbel toe:

```text
authentication:
  anonymous:
    enabled: false
authorization:
  mode: Webhook
```

Herstart daarna met `sudo systemctl restart kubelet`. Test eerst op een enkele node en controleer of monitoring de kubelet nog kan bereiken.

## Controle achteraf

- Een tweede meting toont de aangepaste punten als PASS.
- Alle nodes staan op `Ready` (`kubectl get nodes`).
- Elke geaccepteerde FAIL heeft een reden, eigenaar en herzieningsdatum.

---
id: redos-reguliere-expressies-denial-of-service
title: ReDoS: reguliere expressies als denial-of-service-risico
category: security
subcategory: webapplicatiebeveiliging
description: Slecht opgebouwde regex-patronen kunnen door overmatig backtracken een server laten vastlopen; zo herken en voorkom je dat.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Python, .NET, RE2]
tags: [redos, regex, backtracking, dos, invoervalidatie]
wp: [B1-K1-W3]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij ReDoS (Regular expression Denial of Service) stuurt een aanvaller een korte, speciaal gekozen tekst waardoor een regex-engine extreem lang rekent. Een handvol verzoeken kan dan alle werkprocessen bezet houden.

## Hoe het ontstaat

Veel engines (onder andere in Python, Java, JavaScript en .NET) proberen bij een mislukte match andere verdelingen van de tekst: backtracking. Kan een patroon dezelfde tekens op veel manieren verdelen, dan groeit het aantal pogingen exponentieel.

| Patroon | Probleem | Beter |
|---|---|---|
| `^(a+)+$` | Herhaling binnen herhaling | `^a+$` |
| `^(\w+\s?)*$` | Spatie is optioneel, dus woorden zijn eindeloos te splitsen | `^(\w+(\s\w+)*\s?)?$` |
| `^(a\|aa)+$` | Alternatieven overlappen | `^a+$` |

## Zelf aantonen

Draai dit alleen lokaal. Elke extra letter verdubbelt ongeveer de tijd.

```python
import re
import time

for n in (16, 18, 20, 22):
    tekst = "a" * n + "!"
    start = time.perf_counter()
    re.match(r"^(a+)+$", tekst)
    print(n, round(time.perf_counter() - start, 3), "s")
```

## Maatregelen

1. Begrens de lengte van invoer vóór de regex wordt uitgevoerd.
2. Herschrijf geneste of overlappende herhalingen.
3. Stel een time-out in waar de taal dat ondersteunt.
4. Gebruik waar mogelijk een engine zonder backtracking, zoals RE2, de `regexp`-package van Go of `RegexOptions.NonBacktracking` vanaf .NET 7.
5. Voer nooit een regex uit die een gebruiker zelf aanlevert zonder deze beperkingen.

Time-out in PowerShell via .NET:

```powershell
$opties  = [System.Text.RegularExpressions.RegexOptions]::None
$timeout = [TimeSpan]::FromMilliseconds(200)
try {
    [regex]::IsMatch(('a' * 40 + '!'), '^(a+)+$', $opties, $timeout)
} catch {
    "Afgebroken: $($_.Exception.Message)"
}
```

## Signalen in productie

Een CPU-kern staat op 100 procent, verzoeken lopen in time-outs en een profiler of stacktrace wijst naar de regexfunctie.

## Controle achteraf

- Voor elk patroon op externe invoer is er een lengtegrens.
- Een test met lange, bijna passende invoer eindigt binnen de afgesproken tijd.
- Statische analyse of codereview controleert nieuwe patronen op geneste herhalingen.

---
id: websockets-beveiligen-cross-site-hijacking
title: WebSockets beveiligen: origincontrole, authenticatie en cross-site WebSocket hijacking
category: security
subcategory: webapplicatiebeveiliging
description: De beveiligingsrisico's van WebSocket-verbindingen en de maatregelen bij de handshake en per bericht.
kind: concept
platform: Webapplicaties
difficulty: gevorderd
tech: [WebSocket, Node.js, curl]
tags: [websocket, cswsh, origin, authenticatie, websecurity]
wp: [B1-K1-W3]
status: general
source: OWASP Cheat Sheet Series | https://cheatsheetseries.owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een WebSocket begint als gewoon HTTP-verzoek met `Upgrade`, waarbij de browser cookies meestuurt. De same-origin policy blokkeert het opzetten van zo'n verbinding vanaf een andere site niet. Controleert de server niets, dan kan een kwaadaardige pagina namens een ingelogde bezoeker berichten versturen en antwoorden lezen: cross-site WebSocket hijacking (CSWSH).

## Maatregelen

| Risico | Maatregel |
|---|---|
| Verbinding vanaf vreemde site | `Origin` vergelijken met een exacte lijst |
| Alleen een cookie als bewijs | Daarnaast een eenmalig, kortlevend ticket of CSRF-token; cookie met `SameSite` |
| Afluisteren | Alleen `wss://` |
| Misbruik na het verbinden | Per bericht autoriseren en de inhoud valideren |
| Uitputting | Maximale berichtgrootte, limiet per gebruiker, time-outs |
| Uitgelogde gebruiker blijft verbonden | Verbinding sluiten bij uitloggen of verlopen sessie |

Zet geen langlevend token in de URL: die belandt snel in proxy- en serverlogs. Buiten de browser is `Origin` vrij te vervalsen, dus het vervangt authenticatie niet.

## Voorbeeld met de Node.js-bibliotheek ws

```javascript
const http = require('http');
const { WebSocketServer } = require('ws');

const server = http.createServer();
const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
const toegestaan = new Set(['https://app.example.com']);
const geldigeSessie = (req) => false; // vervang door je eigen sessiecontrole

server.on('upgrade', (req, socket, head) => {
  if (!toegestaan.has(req.headers.origin) || !geldigeSessie(req)) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});

server.listen(8080);
```

## Testen

Test alleen je eigen applicatie, met de sessiecookie van een testaccount.

```bash
curl -i --http1.1 --max-time 5 \
  -H "Connection: Upgrade" -H "Upgrade: websocket" \
  -H "Sec-WebSocket-Version: 13" \
  -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" \
  -H "Origin: https://kwaad.example" \
  -H "Cookie: session=<sessiecookie>" \
  https://app.example.com/ws
```

Een antwoord `101 Switching Protocols` met deze vreemde origin betekent dat de controle ontbreekt.

## Controle achteraf

- Een vreemde of ontbrekende origin krijgt geen `101`.
- De eigen frontend met geldige sessie verbindt wel.
- Na uitloggen wordt een open verbinding verbroken en acties zonder rechten worden per bericht geweigerd.

---
id: emailheader-injectie-contactformulieren
title: E-mailheaderinjectie via contactformulieren voorkomen
category: security
subcategory: webapplicatiebeveiliging
description: Hoe regeleinden in formuliervelden extra mailheaders toevoegen en hoe je invoer en verzending afschermt.
kind: procedure
platform: Webapplicaties
difficulty: gemiddeld
tech: [Python, SMTP, curl]
tags: [header-injectie, contactformulier, spam, crlf, smtp]
wp: [B1-K1-W3]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Mailheaders worden van elkaar gescheiden door regeleinden (CR en LF). Plakt een formulier invoer rechtstreeks in een header, dan kan een aanvaller een regeleinde meesturen en daarna zelf een `Bcc:`-regel toevoegen. Je website verstuurt dan spam vanaf jouw domein, met schade aan de afleverreputatie.

## Voorbeeld van de aanval

Ingevuld als onderwerp, met een echt regeleinde ertussen:

```text
Vraag over levering
Bcc: slachtoffer1@example.com, slachtoffer2@example.com
```

## Veilige verzending

1. Zet ontvanger en afzender vast in de configuratie.
2. Gebruik het adres van de bezoeker alleen als `Reply-To`, na validatie.
3. Weiger CR en LF in alle velden die in een header komen.
4. Gebruik een mailbibliotheek in plaats van zelf headerteksten samen te stellen.

```python
import re
import smtplib
from email.message import EmailMessage

ADRES = re.compile(r"[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,190}")

def verstuur(naam, afzender, onderwerp, bericht):
    for veld in (naam, afzender, onderwerp):
        if "\r" in veld or "\n" in veld:
            raise ValueError("regeleinde niet toegestaan")
    if not ADRES.fullmatch(afzender):
        raise ValueError("ongeldig e-mailadres")

    msg = EmailMessage()
    msg["From"] = "website@example.com"
    msg["To"] = "info@example.com"
    msg["Reply-To"] = afzender
    msg["Subject"] = f"Contactformulier: {onderwerp[:100]}"
    msg.set_content(f"Naam: {naam}\n\n{bericht}")

    with smtplib.SMTP("localhost") as smtp:
        smtp.send_message(msg)
```

Het berichtveld mag wel regeleinden bevatten, omdat het in de body staat.

## Extra beschermlagen

| Maatregel | Effect |
|---|---|
| Limiet per IP-adres en per uur | Beperkt massaal misbruik |
| CSRF-token en spamfilter of honeypotveld | Houdt eenvoudige bots tegen |
| SMTP-relay met eigen account en verzendlimiet | Beperkt de schade bij een fout |
| Monitoring van de mailwachtrij (`postqueue -p`) | Misbruik valt snel op |

## Testen

Doe dit alleen op een eigen testomgeving met een mailserver die niets naar buiten stuurt. Pas de URL en veldnamen aan.

```bash
curl -i https://test.example.com/contact \
  --data-urlencode "naam=Test" \
  --data-urlencode "email=test@example.com" \
  --data-urlencode $'onderwerp=Proef\r\nBcc: tweede@example.com' \
  --data-urlencode "bericht=Testbericht"
```

## Controle achteraf

- De testaanvraag wordt geweigerd en er komt geen bericht bij het tweede adres aan.
- Een gewone inzending komt wel aan, met het bezoekersadres als `Reply-To`.
- Weigeringen worden gelogd en er is een verzendlimiet actief.

---
id: browsermeldingen-notificatiespam-blokkeren
title: Kwaadaardige browsermeldingen (notificatiespam) herkennen en blokkeren
category: security
subcategory: endpointbeveiliging
description: Websites misbruiken pushmeldingen voor nepwaarschuwingen; je trekt de toestemming in en blokkeert meldingen centraal.
kind: troubleshooting
platform: Windows met Edge, Chrome of Firefox
difficulty: beginner
tech: [Microsoft Edge, Google Chrome, Mozilla Firefox]
tags: [notificaties, pushmeldingen, scareware, browser, groepsbeleid]
wp: [B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker ziet rechtsonder meldingen als "Uw pc is besmet" en denkt aan een virus. Vaak heeft een website via een misleidende knop (bijvoorbeeld "Klik op Toestaan om te bewijzen dat u geen robot bent") toestemming gekregen om pushmeldingen te sturen.

## Herkennen

| Kenmerk | Uitleg |
|---|---|
| Melding noemt een browser en een vreemd domein | Het is een websitemelding, geen waarschuwing van Windows of de virusscanner |
| Verschijnt ook zonder geopende tab | Een service worker ontvangt de pushberichten op de achtergrond |
| Dringende toon, aftelklok of telefoonnummer | Bedoeld om te laten klikken, betalen of bellen |

## Oplossen op een werkplek

1. Laat de gebruiker nergens op klikken en niet bellen.
2. Open `edge://settings/content/notifications` of `chrome://settings/content/notifications`.
3. Verwijder onbekende sites bij de toegestane meldingen. In Firefox staat dit bij de instellingen onder Privacy en beveiliging, bij de machtigingen voor meldingen.
4. Controleer geïnstalleerde extensies en webapps.
5. Is er iets gedownload of toegang op afstand verleend, behandel het dan als beveiligingsincident en voer een volledige scan uit.

## Centraal uitschakelen

Edge en Chrome hebben het beleid `DefaultNotificationsSetting`; waarde `2` blokkeert meldingen. Uitzonderingen zet je in `NotificationsAllowedForUrls`. Stel dit in via groepsbeleid (met de beheersjablonen van de browser) of Intune. Voor een test op een enkele machine, als administrator:

```powershell
$paden = 'HKLM:\SOFTWARE\Policies\Microsoft\Edge',
         'HKLM:\SOFTWARE\Policies\Google\Chrome'
foreach ($pad in $paden) {
    if (-not (Test-Path $pad)) { New-Item -Path $pad -Force | Out-Null }
    New-ItemProperty -Path $pad -Name DefaultNotificationsSetting `
        -Value 2 -PropertyType DWord -Force | Out-Null
}
```

Voor Firefox gebruik je het beleid `Permissions`, bijvoorbeeld in `policies.json`:

```text
{
  "policies": {
    "Permissions": {
      "Notifications": { "BlockNewRequests": true, "Locked": true }
    }
  }
}
```

`BlockNewRequests` houdt alleen nieuwe verzoeken tegen; bestaande toestemmingen in Firefox verwijder je apart. Houd rekening met webapplicaties die meldingen nodig hebben, zoals webmail of chat.

## Controle achteraf

- `edge://policy` of `chrome://policy` toont het beleid zonder fout.
- Een eerder toegestane testsite kan geen melding meer tonen en een toegestane bedrijfssite wel.
- De gebruiker weet dat hij bij een onverwachte vraag op Blokkeren klikt.

---
id: entra-smart-lockout-cloud-vergrendeling
title: Entra Smart Lockout: hoe accountvergrendeling in de cloud werkt
category: security
subcategory: identiteitsbeveiliging
description: Werking en instellingen van Entra Smart Lockout en de afstemming met het lockoutbeleid van Active Directory bij hybride identiteiten.
kind: reference
platform: Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, Active Directory, Microsoft Graph]
tags: [smart lockout, entra, password spray, hybride, aanmeldingen]
wp: [P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Smart Lockout remt wachtwoordraden en password spraying af zonder de echte gebruiker onnodig buiten te sluiten. Het staat altijd aan en is niet uit te schakelen.

## Werking

- Mislukte pogingen vanaf bekende en onbekende locaties worden apart geteld. Een aanvaller van elders vergrendelt zo minder snel de gebruiker op zijn vertrouwde plek.
- Herhaalt iemand hetzelfde foute wachtwoord, dan telt dat in de regel niet steeds mee (bij de laatste drie foute wachtwoorden). Dit geldt niet voor pass-through authentication.
- Na de drempel volgt een korte blokkade, die bij volgende mislukkingen langer wordt.

## Instellingen

In het Entra-beheercentrum onder Authentication methods, Password protection. Aanpassen vereist Entra ID P1 of hoger.

| Instelling | Standaard (publieke cloud) |
|---|---|
| Lockout threshold | 10 mislukte pogingen |
| Lockout duration in seconds | 60 |

Voor Azure US Government is de standaarddrempel lager.

## Samenhang met on-premises beleid

Met password hash sync controleert Entra het wachtwoord zelf; de cloudvergrendeling staat dan los van Active Directory. Met pass-through authentication wordt elke poging door een domeincontroller gecontroleerd. Stem dan af:

| Regel | Voorbeeld Entra | Voorbeeld AD |
|---|---|---|
| Entra-drempel duidelijk lager dan AD-drempel (AD minstens 2 tot 3 keer zo hoog) | 5 | 15 |
| Entra-duur langer dan de AD-vergrendelingsduur | 120 seconden | 1 minuut |

Zo blokkeert de cloud de aanval voordat het AD-account vergrendelt. Lees het AD-beleid uit:

```powershell
Get-ADDefaultDomainPasswordPolicy |
    Select-Object LockoutThreshold, LockoutDuration, LockoutObservationWindow
```

Gelden er Fine-Grained Password Policies, controleer die dan ook.

## Onderzoeken

In de aanmeldingslogboeken duidt foutcode 50053 op een vergrendeld account of een geblokkeerde aanmelding vanaf een verdacht IP-adres. Lees daarom de foutreden.

```powershell
Connect-MgGraph -Scopes 'AuditLog.Read.All'
Get-MgAuditLogSignIn -Filter "status/errorCode eq 50053" -Top 50 |
    Select-Object CreatedDateTime, UserPrincipalName, IPAddress, AppDisplayName
```

Veel accounts vanaf dezelfde bron wijst op password spraying. Verhoog dan niet de drempel, maar dwing MFA af en blokkeer verouderde authenticatie.

## Controle achteraf

- Drempel en duur zijn vergeleken met het AD-beleid en de keuze is vastgelegd.
- Een testaccount wordt na te veel verschillende foute wachtwoorden in de cloud geblokkeerd zonder dat het AD-account vergrendelt.
- De getroffen gebruiker kan na afloop weer aanmelden of zelf het wachtwoord herstellen.
