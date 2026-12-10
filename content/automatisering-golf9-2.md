---
id: auto-bash-parameter-expansion-recepten
title: Bash Parameter Expansion voor snelle tekstbewerking zonder subshells
category: automatisering
subcategory: Bash
description: Variabelen veilig voorzien van standaardwaarden, prefixen of suffixen strippen en patronen vervangen met ingebouwde Bash Parameter Expansion zonder trage subshells.
kind: reference
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [Bash, parameter-expansion, variabelen, stringbewerking, subshell, prestaties, standaardwaarde, scripting]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, bash-functies-arrays-getopts, bash-tekstverwerking-awk-sed-cut, auto-bash-find-exec-null-spaties]
status: practice
errorcodes: []
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/html_node/Shell-Parameter-Expansion.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel shellscripts worden externe programma's zoals `basename`, `dirname`, `sed` of `tr` in een lus aangeroepen om bestandsnamen of variabelen te bewerken. Elke aanroep start een nieuw subproces (`fork` en `exec`), wat scripts bij duizenden regels merkbaar vertraagt. Met Bash Parameter Expansion voer je standaardwaarden, padbewerkingen, vervangingen en hoofdletterconversies direct in het geheugen van de shell uit, zonder externe commando's of subshells.

## Kernonderdelen en opties

| Expressie | Werking | Typisch praktijkvoorbeeld |
| --- | --- | --- |
| `${var:-default}` | Gebruikt `default` als `var` leeg of niet gezet is | Standaardpoort of configuratiepad instellen |
| `${var:?foutmelding}` | Stopt script met foutmelding als `var` leeg of ongedefinieerd is | Verplichte omgevingsvariabele afdwingen |
| `${var#patroon}` | Verwijdert kortste overeenkomende prefix vanaf links | Eerste map of voorvoegsel strippen |
| `${var##patroon}` | Verwijdert langste overeenkomende prefix vanaf links | Bestandsnaam uit volledig pad halen (`basename`) |
| `${var%patroon}` | Verwijdert kortste overeenkomende suffix vanaf rechts | Bestandsextensie verwijderen |
| `${var%%patroon}` | Verwijdert langste overeenkomende suffix vanaf rechts | Alle extensies (`.tar.gz`) strippen |
| `${var/oud/nieuw}` | Vervangt eerste match van `oud` door `nieuw` | Enkelvoudige pad- of labelvervanging |
| `${var//oud/nieuw}` | Vervangt alle matches van `oud` door `nieuw` | Spaties omzetten naar koppeltekens |
| `${var,,}` / `${var^^}` | Zet hele waarde om naar kleine letters of hoofdletters (Bash 4+) | Normaliseren van omgevingen (`PROD` -> `prod`) |
| `${#var}` | Geeft de tekenlengte van de string terug | Minimale lengte of lege invoer controleren |

## Stappenplan en voorbeeldscript

Onderstaand script verwerkt bestandspaden, valideert verplichte variabelen en normaliseert namen volledig met ingebouwde Parameter Expansion. Let op het gebruik van dubbele aanhalingstekens rond elke expansie om word splitting en globbing te voorkomen.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

# Verplichte variabele afdwingen en optionele waarden van defaults voorzien
omgeving="${DEPLOY_ENV:?Stel DEPLOY_ENV in (bijv. dev, test of prod)}"
omgeving="${omgeving,,}"
doelmap="${TARGET_DIR:-/var/backups/applicatie}"
retentie_dagen="${RETENTION_DAYS:-14}"

pad="/srv/uploads/Klant Rapport 2026.tar.gz"

# Pad- en bestandsbewerkingen zonder dirname, basename of sed
mapnaam="${pad%/*}"
bestandsnaam="${pad##*/}"
zonder_laatste_ext="${bestandsnaam%.*}"
basisnaam="${bestandsnaam%%.*}"

# Spaties vervangen door underscores en alles in kleine letters zetten
veilige_naam="${basisnaam// /_}"
veilige_naam="${veilige_naam,,}"

printf 'Omgeving        : %s\n' "$omgeving"
printf 'Doelmap         : %s (retentie: %s dagen)\n' "$doelmap" "$retentie_dagen"
printf 'Mapnaam         : %s\n' "$mapnaam"
printf 'Bestandsnaam    : %s\n' "$bestandsnaam"
printf 'Zonder 1 ext    : %s\n' "$zonder_laatste_ext"
printf 'Basisnaam       : %s\n' "$basisnaam"
printf 'Veilige naam    : %s (lengte: %d)\n' "$veilige_naam" "${#veilige_naam}"
```

Gebruik `${var:-default}` wanneer een lege string óók de standaardwaarde moet krijgen, en `${var-default}` (zonder dubbele punt) alleen wanneer een expliciet leeg gezette variabele leeg mag blijven. Voor het toekennen van een standaardwaarde aan de variabele zelf bestaat `${var:=default}`.

## Voorbeeld

```text output
$ DEPLOY_ENV=Prod ./pad-normaliseren.sh
Omgeving        : prod
Doelmap         : /var/backups/applicatie (retentie: 14 dagen)
Mapnaam         : /srv/uploads
Bestandsnaam    : Klant Rapport 2026.tar.gz
Zonder 1 ext    : Klant Rapport 2026.tar
Basisnaam       : Klant Rapport 2026
Veilige naam    : klant_rapport_2026 (lengte: 18)
```

## Veelvoorkomende fouten

- **Glob-patronen verwarren met reguliere expressies**: In `${var#patroon}` en `${var//oud/nieuw}` gebruikt Bash shell-globs (`*`, `?`, `[a-z]`), geen PCRE of regex. Zo matcht `*` willekeurige tekens, niet `.*`.
- **`set -u` en niet-bestaande variabelen**: Bij `set -u` geeft `${var}` zonder standaardwaarde een `unbound variable`-fout. Gebruik `${var:-}` om veilig een lege fallback te geven.
- **Geen slash in pad bij `${pad%/*}`**: Bevat `$pad` geen `/` (bijvoorbeeld alleen `rapport.log`), dan blijft de string ongewijzigd in plaats van `.` terug te geven zoals `dirname`. Controleer eerst met `[[ "$pad" == */* ]]`.
- **Ongequote expansies**: Zonder dubbele aanhalingstekens rond `${veilige_naam}` breekt de shell waarden met spaties of `*` op in meerdere argumenten.

## Controle achteraf

Controleer de Bash-versie (4.0+ is vereist voor `${var,,}` en `${var^^}`) en test het script zowel met als zonder verplichte variabelen, inclusief een syntaxischeck met ShellCheck.

```bash safe
bash --version | head -n 1
shellcheck pad-normaliseren.sh
# Test of de verplichte variabele netjes faalt met exitcode > 0
env -u DEPLOY_ENV ./pad-normaliseren.sh || echo "Verwachte fout bij ontbrekende DEPLOY_ENV"
```

---
id: auto-bash-associative-arrays-tellertabellen
title: Associatieve arrays (declare -A) gebruiken voor tellingen en lookups
category: automatisering
subcategory: Bash
description: Sleutel-waardetabellen bouwen met declare -A in Bash 4+ om logbestanden te aggregeren, configuratielookups uit te voeren en dubbele invoer te filteren.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [Bash, associative-array, declare-A, tellertabel, deduplicatie, lookup, loganalyse, scripting]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-functies-arrays-getopts, bash-tekstverwerking-awk-sed-cut, auto-bash-parameter-expansion-recepten, auto-bash-awk-meerdere-bestanden-join]
status: practice
errorcodes: []
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/html_node/Arrays.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard Bash-arrays zijn numeriek geïndexeerd (`0`, `1`, `2`). Zodra je aantallen per IP-adres wilt bijhouden, hostnamen wilt mappen naar omgevingen of dubbele records wilt overslaan, schieten numerieke arrays tekort. Met associatieve arrays (`declare -A`) bouw je direct in Bash snelle hash-tabellen met willekeurige tekstsleutels, zonder tijdelijke bestanden of herhaalde `grep`-aanroepen.

## Kernonderdelen en opties

| Syntaxis | Betekenis | Aandachtspunt |
| --- | --- | --- |
| `declare -A tabel=()` | Declareert een lege associatieve array | Verplicht vóór eerste toekenning; vereist Bash 4.0+ |
| `tabel["$sleutel"]="$waarde"` | Slaat een waarde op onder een tekstsleutel | Quote de sleutel altijd bij spaties of speciale tekens |
| `(( ++tabel["$sleutel"] ))` | Verhoogt een teller atomair binnen het script | Gebruik prefix `++` zodat exitcode nooit 1 is bij `set -e` |
| `${!tabel[@]}` | Geeft alle sleutels van de array terug | Volgorde is hash-bepaald, niet gesorteerd |
| `${tabel[@]}` | Geeft alle waarden van de array terug | Combineer met `printf` of een `for`-lus |
| `[[ -v tabel["$sleutel"] ]]` | Controleert of een sleutel bestaat (Bash 4.3+) | Veilig bij `set -u`, ook als de waarde leeg is |
| `unset 'tabel["$sleutel"]'` | Verwijdert een specifieke sleutel uit de tabel | Quote het argument tegen globbing |

## Stappenplan en voorbeeldscript

Het volgende script analyseert een webserver-toegangslog in één leesbeurt: het telt verzoeken per HTTP-statuscode, houdt unieke IP-adressen bij en koppelt statuscodes aan leesbare omschrijvingen via een tweede associatieve lookup-tabel.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

logbestand="${1:?Geef een pad naar een toegangslog op}"

declare -A status_omschrijving=(
    [200]="OK"
    [301]="Moved Permanently"
    [403]="Forbidden"
    [404]="Not Found"
    [500]="Internal Server Error"
)

declare -A status_telling=()
declare -A gezien_ip=()

# Regelformaat: IP - - [datum] "METHOD /pad HTTP/1.1" STATUS BYTES
while IFS= read -r regel; do
    [[ -z "$regel" ]] && continue
    ip="${regel%% *}"
    # Haal statuscode op uit het deel na de laatste dubbele quote
    rest="${regel##*\" }"
    status="${rest%% *}"

    [[ "$status" =~ ^[0-9]{3}$ ]] || continue

    gezien_ip["$ip"]=1
    status_telling["$status"]=$(( ${status_telling["$status"]:-0} + 1 ))
done < "$logbestand"

printf 'Unieke IP-adressen: %d\n\n' "${#gezien_ip[@]}"
printf '%-8s %-24s %s\n' "STATUS" "OMSCHRIJVING" "AANTAL"

# Sleutels sorteren via subproces voor stabiele rapportage
while IFS= read -r code; do
    tekst="${status_omschrijving[$code]:-Onbekend}"
    printf '%-8s %-24s %d\n' "$code" "$tekst" "${status_telling[$code]}"
done < <(printf '%s\n' "${!status_telling[@]}" | sort -n)
```

Door `status_telling["$status"]=$(( ${status_telling["$status"]:-0} + 1 ))` te gebruiken werkt de teller probleemloos onder `set -euo pipefail`, ook wanneer een sleutel voor het eerst voorkomt.

## Voorbeeld

```text output
$ ./log-teller.sh /var/log/nginx/access.log
Unieke IP-adressen: 42

STATUS   OMSCHRIJVING             AANTAL
200      OK                       1845
301      Moved Permanently        37
404      Not Found                112
500      Internal Server Error    4
```

## Veelvoorkomende fouten

- **Vergeten `declare -A` te gebruiken**: Zonder `declare -A` ziet Bash `tabel["web01"]=1` als een numerieke array, evalueert `web01` als rekenkundige variabele (`0`) en overschrijft steeds index `0`.
- **Post-increment onder `set -e`**: `(( teller["$k"]++ ))` geeft bij de eerste keer (`0` -> `1`) de oude waarde `0` terug, wat in Bash als exitcode `1` geldt en het script bij `set -e` direct afbreekt. Gebruik `(( ++teller["$k"] ))` of `teller["$k"]=$(( ${teller["$k"]:-0} + 1 ))`.
- **Variabelen aanpassen in een pipe**: `cat log | while read ...` draait de `while`-lus in een subshell, waardoor alle wijzigingen in de associatieve array verloren gaan zodra de lus eindigt. Gebruik altijd `< "$logbestand"` of process substitution `< <(...)`.
- **Associatieve array binnen een functie zonder `-g`**: `declare -A` in een functie maakt de array lokaal. Gebruik `declare -gA` als de tabel globaal beschikbaar moet blijven.

## Controle achteraf

Test het script op een klein testbestand met bekende dubbele IP-adressen en een onbekende statuscode (zoals `418`) om te verifiëren dat tellingen en defaults exact kloppen.

```bash safe
bash --version | head -n 1
shellcheck log-teller.sh
printf '10.0.0.1 - - [01/Dec/2026] "GET / HTTP/1.1" 200 512\n10.0.0.1 - - [01/Dec/2026] "GET /x HTTP/1.1" 418 12\n' > /tmp/test.log
./log-teller.sh /tmp/test.log
rm -f /tmp/test.log
```

---
id: auto-bash-process-substitution-pipes
title: Process Substitution en Named Pipes (mkfifo) voor complexe datastromen
category: automatisering
subcategory: Bash
description: Uitvoer van commando's direct als virtuele bestanden koppelen met Process Substitution (<(cmd)) en Named Pipes (mkfifo) zonder tijdelijke bestanden achter te laten.
kind: procedure
platform: Linux / Bash
difficulty: gevorderd
tech: [Bash, Linux]
tags: [Bash, process-substitution, mkfifo, named-pipe, fifo, diff, tee, datastromen, redirection]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-here-doc-herestring-redirection, bash-script-signalen-opruimen-trap, auto-bash-associative-arrays-tellertabellen, auto-bash-awk-meerdere-bestanden-join]
status: practice
errorcodes: []
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/html_node/Process-Substitution.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard pipes (`|`) verbinden slechts één uitvoer met één invoer. Zodra een commando twee bestandsargumenten verwacht (zoals `diff`, `comm` of `join`), of wanneer je één datastroom tegelijk naar meerdere verwerkers wilt splitsen, grijpen beheerders vaak naar tijdelijke bestanden op schijf. Met Process Substitution (`<(cmd)` en `>(cmd)`) en Named Pipes (`mkfifo`) stuur je datastromen rechtstreeks door het geheugen, zonder schijfbelasting en zonder subshell-verlies bij `while read`-lussen.

## Kernonderdelen en opties

| Mechanisme | Syntaxis | Werking en toepassing |
| --- | --- | --- |
| Input Process Substitution | `<(commando)` | Stelt `stdout` van `commando` beschikbaar als `/dev/fd/63`-pad |
| Output Process Substitution | `>(commando)` | Stelt `stdin` van `commando` beschikbaar als schrijfbaar pad (bijv. met `tee`) |
| Named Pipe aanmaken | `mkfifo pad` | Maakt een persistente FIFO-special file op het bestandssysteem |
| Pipe zonder subshell | `while read ...; done < <(cmd)` | Houdt variabelen en arrays in de hoofdshell beschikbaar |
| Meervoudige vertakking | `tee >(cmd1) >(cmd2) >/dev/null` | Voert dezelfde stroom parallel door meerdere filters |

## Stappenplan en voorbeeldscript

### Stap 1: Twee commando-uitvoeren direct vergelijken en stromen splitsen

Met `<(...)` vergelijk je gesorteerde pakketlijsten of serverconfiguraties zonder tussenbestanden. Met `tee >(...)` bereken je tijdens een back-up tegelijk een SHA256-checksum én tel je het aantal bytes.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

# 1. Vergelijk actieve services tussen twee lijsten zonder tijdelijke bestanden
diff -u \
    <(systemctl list-unit-files --type=service --state=enabled --no-legend | awk '{print $1}' | sort) \
    <(sort /etc/beheer/baseline-services.txt) || true

# 2. Lees commando-uitvoer in de hoofdshell zodat de teller behouden blijft
aantal_fouten=0
while IFS= read -r regel; do
    aantal_fouten=$(( aantal_fouten + 1 ))
    printf '[FOUT %d] %s\n' "$aantal_fouten" "$regel"
done < <(journalctl -u nginx --since "1 hour ago" -p err --no-pager -q)

printf 'Totaal gevonden foutregels: %d\n' "$aantal_fouten"
```

### Stap 2: Named Pipe (`mkfifo`) veilig gebruiken en opruimen

Gebruik `mkfifo` wanneer twee losse processen (of een script en een achtergrondproces) over een bekend pad moeten communiceren. Ruim de FIFO altijd op met een `trap`, en onthoud dat openen van een FIFO blokkeert tot zowel lezer als schrijver aangesloten zijn.

```bash change
#!/usr/bin/env bash
set -euo pipefail

werkdir="$(mktemp -d)"
fifo="$werkdir/logstroom.fifo"
trap 'rm -rf "$werkdir"' EXIT

mkfifo -m 0600 "$fifo"

# Start consument op de achtergrond die regels filtert en telt
awk '/ERROR|CRITICAL/ { print strftime("%H:%M:%S"), $0; fflush() }' "$fifo" > "$werkdir/alerts.log" &
lezer_pid=$!

# Producent schrijft naar de FIFO
{
    echo "INFO applicatie gestart"
    echo "ERROR database timeout op db01"
    echo "CRITICAL schijfruimte onder 5 procent"
} > "$fifo"

# Wacht tot de achtergrondlezer klaar is met verwerken
wait "$lezer_pid"
cat "$werkdir/alerts.log"
```

## Voorbeeld

```text output
$ ./fifo-demo.sh
14:18:02 ERROR database timeout op db01
14:18:02 CRITICAL schijfruimte onder 5 procent
```

## Veelvoorkomende fouten

- **Deadlock bij `mkfifo`**: Als je in hetzelfde proces eerst `echo tekst > "$fifo"` uitvoert zonder dat er al een lezer op de achtergrond draait, blijft het script oneindig wachten. Start de lezer of schrijver altijd eerst op de achtergrond (`&`).
- **Spatie tussen `<` en `(`**: `< (cmd)` is een syntaxisfout. Schrijf altijd `<(cmd)` en `>(cmd)` aan elkaar vast.
- **Process Substitution in `sh` (POSIX-modus)**: `<(cmd)` is een Bash/Zsh/Ksh-uitbreiding en werkt niet onder `/bin/sh` (zoals `dash` op Debian/Ubuntu). Gebruik altijd `#!/usr/bin/env bash`.
- **Exitcode van `<(cmd)` negeren**: Een fout binnen `<(cmd)` laat het hoofdcommando niet automatisch falen. Gebruik in Bash 4.4+ `wait $!` als je de exitcode van een achtergrondproces of proces-substitutie wilt controleren.

## Controle achteraf

Verifieer dat de tijdelijke FIFO-map na afloop echt is verwijderd en dat er geen losse achtergrondprocessen actief blijven.

```bash safe
shellcheck fifo-demo.sh
./fifo-demo.sh
# Controleer of er geen wees-FIFO's in /tmp achterblijven
find /tmp -maxdepth 2 -type p -user "$USER" 2>/dev/null
```

---
id: auto-bash-coproc-background-wait
title: Achtergrondprocessen beheren in Bash met PID-arrays en wait -n
category: automatisering
subcategory: Bash
description: Beheerde parallellisatie in Bash bouwen met achtergrondtaken, PID-arrays, wait -n en maximale gelijktijdigheid zonder het systeem te overbelasten.
kind: script
platform: Linux / Bash
difficulty: gevorderd
tech: [Bash, Linux]
tags: [Bash, parallel, achtergrondprocessen, wait-n, PID, concurrency, exitcode, batchverwerking]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-xargs-parallel-batchverwerking, bash-script-signalen-opruimen-trap, auto-bash-process-substitution-pipes, auto-bash-debuggen-set-x-ps4-trap]
status: practice
errorcodes: []
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/html_node/Job-Control-Builtins.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een beheerscript honderden servers controleert of grote aantallen back-ups comprimeert, is sequentiële uitvoering te traag. Maar alle taken tegelijk met `&` starten leidt tot CPU-uitputting, overbelaste netwerkverbindingen of een volgelopen procestabel. Met PID-arrays en `wait -n` (Bash 4.3+) bouw je een lichtgewicht worker-pool met een strikt maximum aan gelijktijdige taken én volledige controle over individuele exitcodes.

## Kernonderdelen en opties

| Onderdeel | Functie | Versie / opmerking |
| --- | --- | --- |
| `commando &` | Start `commando` asynchroon op de achtergrond | `$!` bevat direct de PID van deze taak |
| `wait "$pid"` | Wacht op een specifieke PID en retourneert diens exitcode | Werkt in elke Bash-versie |
| `wait -n` | Wacht tot de eerstvolgende achtergrondtaak klaar is | Vereist Bash 4.3+; ideaal voor concurrency-limiet |
| `wait -n -p klaar_pid` | Slaat de voltooide PID op in variabele `klaar_pid` | Vereist Bash 5.1+ |
| `jobs -rp` | Toont PID's van momenteel draaiende achtergrondtaken | Handig voor het tellen van actieve workers |
| `trap ... INT TERM` | Beëindigt kindprocessen netjes bij afbreken (`Ctrl+C`) | Voorkomt achterblijvende achtergrondtaken |

## Stappenplan en voorbeeldscript

Het onderstaande script controleert een lijst hosts parallel met maximaal `MAX_JOBS` gelijktijdige workers. Zodra het maximum bereikt is, wacht `wait -n` tot één slot vrijkomt voordat de volgende host wordt gestart. Aan het einde verzamelt een PID-tabel de exacte exitcode per host.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

MAX_JOBS="${MAX_JOBS:-4}"
hosts=(web01.intern web02.intern db01.intern cache01.intern api01.intern api02.intern)

declare -A pid_naar_host=()
mislukt=0

opruimen() {
    local pids
    pids="$(jobs -rp)"
    if [[ -n "$pids" ]]; then
        # shellcheck disable=SC2086
        kill $pids 2>/dev/null || true
    fi
}
trap opruimen INT TERM

controleer_host() {
    local host="$1"
    if ping -c 1 -W 2 "$host" >/dev/null 2>&1; then
        printf '[OK]   %s bereikbaar\n' "$host"
        return 0
    else
        printf '[FOUT] %s niet bereikbaar\n' "$host" >&2
        return 1
    fi
}

for host in "${hosts[@]}"; do
    # Beperk het aantal gelijktijdige achtergrondtaken tot MAX_JOBS
    while (( $(jobs -rp | wc -l) >= MAX_JOBS )); do
        wait -n || true
    done

    controleer_host "$host" &
    pid_naar_host["$!"]="$host"
done

# Verzamel definitieve status van elke gestarte taak
for pid in "${!pid_naar_host[@]}"; do
    if ! wait "$pid"; then
        printf 'Controle gefaald voor: %s (PID %s)\n' "${pid_naar_host[$pid]}" "$pid" >&2
        mislukt=$(( mislukt + 1 ))
    fi
done

printf 'Klaar. Totaal hosts: %d, mislukt: %d\n' "${#hosts[@]}" "$mislukt"
(( mislukt == 0 ))
```

Let op dat `wait -n || true` in de hoofd-lus voorkomt dat `set -e` het script voortijdig afbreekt wanneer één host faalt. De definitieve fouttelling gebeurt gecontroleerd in de tweede `for`-lus (of per direct via `wait -n -p` in Bash 5.1+).

## Voorbeeld

```text output
$ MAX_JOBS=3 ./parallel-hostcheck.sh
[OK]   web01.intern bereikbaar
[OK]   web02.intern bereikbaar
[FOUT] db01.intern niet bereikbaar
[OK]   cache01.intern bereikbaar
[OK]   api01.intern bereikbaar
[OK]   api02.intern bereikbaar
Controle gefaald voor: db01.intern (PID 14823)
Klaar. Totaal hosts: 6, mislukt: 1
```

## Veelvoorkomende fouten

- **Exitcodes verliezen met losse `wait`**: Een kale `wait` zonder PID-argument geeft altijd exitcode `0` terug, zelfs als achtergrondtaken zijn mislukt. Wacht altijd expliciet per PID of controleer de retourcode van `wait -n`.
- **Verouderde Bash-versie**: `wait -n` bestaat vanaf Bash 4.3 (op macOS staat standaard nog Bash 3.2). Controleer `BASH_VERSINFO` als het script draagbaar moet zijn.
- **Door elkaar lopende uitvoer**: Wanneer meerdere achtergrondtaken veel regels naar `stdout` schrijven, kunnen regels door elkaar raken. Schrijf lange uitvoer eerst naar een per-taak logbestand in een `mktemp -d`-map en toon de uitvoer na `wait`.
- **Vergeten `trap` op `INT`/`TERM`**: Als de beheerder op `Ctrl+C` drukt, kunnen achtergrondprocessen blijven draaien. Een `trap` met `jobs -rp` ruimt actieve kindprocessen direct op.

## Controle achteraf

Controleer de Bash-versie, valideer met `shellcheck` en meet met `time` dat de looptijd bij `MAX_JOBS=4` merkbaar korter is dan bij `MAX_JOBS=1`.

```bash safe
bash --version | head -n 1
shellcheck parallel-hostcheck.sh
time MAX_JOBS=1 ./parallel-hostcheck.sh || true
time MAX_JOBS=4 ./parallel-hostcheck.sh || true
```

---
id: auto-bash-expect-interactieve-prompts
title: Legacy interactieve CLI-tools automatiseren met expect
category: automatisering
subcategory: Bash
description: Interactieve terminalprompts van legacy-tools en netwerkapparatuur betrouwbaar automatiseren met expect, inclusief veilige omgang met inloggegevens en betere alternatieven.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, Expect, Linux]
tags: [Expect, Bash, interactief, automatisering, prompts, PTY, legacy, ssh, timeout]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, bash-script-signalen-opruimen-trap, auto-bash-debuggen-set-x-ps4-trap, auto-bash-dialog-whiptail-menu-scripts]
status: practice
errorcodes: []
source: Expect Manual Page (NIST / Linux man-pages) | https://linux.die.net/man/1/expect | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sommige oudere CLI-hulpprogramma's, netwerkswitches of verouderde installatiescripts negeren standaard invoer via een pipe (`echo ja | tool`) omdat ze rechtstreeks een interactieve pseudo-terminal (PTY) uitlezen. Met `expect` (gebaseerd op Tcl) simuleer je een echte gebruiker: het script wacht op specifieke promptteksten en stuurt precies het juiste antwoord terug. Gebruik `expect` echter pas wanneer niet-interactieve opties (zoals SSH-keys, API's of `--yes`/`--batch`-vlaggen) niet beschikbaar zijn.

## Kernonderdelen en opties

| Onderdeel / Alternatief | Functie | Wanneer kiezen |
| --- | --- | --- |
| `spawn <commando>` | Start een programma gekoppeld aan een pseudo-terminal | Startpunt van elk `expect`-script |
| `expect { ... }` | Wacht op één of meer tekstpatronen of `timeout` / `eof` | Verschillende paden (succes, fout, hostkey) afhandelen |
| `send -- "<tekst>\r"` | Stuurt tekst gevolgd door Enter naar het proces | Gebruik `--` zodat tekst met `-` niet als vlag geldt |
| `set timeout 20` | Maximale wachttijd in seconden per `expect`-blok | Voorkomt eindeloos hangende pipelines |
| `log_user 0` | Onderdrukt echo van sessie-uitvoer naar `stdout` | Voorkomt dat wachtwoorden in CI-logs lekken |
| **Alternatief: SSH-keys / `-o BatchMode=yes`** | Sleutelgebaseerde authenticatie zonder wachtwoordprompt | Altijd verkiezen boven `expect` voor SSH/SCP/SFTP |
| **Alternatief: `--batch` / `-y` / `DEBIAN_FRONTEND=noninteractive`** | Ingebouwde niet-interactieve modus van moderne tools | Altijd betrouwbaarder en eenvoudiger te onderhouden |

## Stappenplan en voorbeeldscript

### Stap 1: Installeer `expect` en lees geheimen uit omgevingsvariabelen

Zet nooit wachtwoorden hardcoded in een `expect`-script en geef ze ook niet mee als CLI-argument (anders zijn ze zichtbaar in `ps aux`). Lees ze via `$env(...)` uit omgevingsvariabelen die veilig door je vault of CI-runner worden geïnjecteerd.

```bash change
# Debian / Ubuntu
sudo apt-get update && sudo apt-get install -y expect
```

### Stap 2: Wrapper-script met `expect` en strikte timeout-afhandeling

Onderstaand voorbeeld automatiseert een legacy-beheertool (`legacy-switch-cli`) die om een gebruikersnaam, wachtwoord en bevestiging vraagt, en geeft een duidelijke exitcode terug aan de aanroepende Bash-shell.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

: "${DEVICE_HOST:?Stel DEVICE_HOST in}"
: "${DEVICE_USER:?Stel DEVICE_USER in}"
: "${DEVICE_PASS:?Stel DEVICE_PASS in}"

export DEVICE_HOST DEVICE_USER DEVICE_PASS

/usr/bin/expect -f - <<'EOF'
set timeout 15
log_user 0

set host $env(DEVICE_HOST)
set user $env(DEVICE_USER)
set pass $env(DEVICE_PASS)

spawn legacy-switch-cli --host $host

expect {
    "Username:" {
        send -- "$user\r"
        exp_continue
    }
    "Password:" {
        send -- "$pass\r"
    }
    timeout {
        send_user "FOUT: Timeout bij wachten op inlogprompt\n"
        exit 124
    }
    eof {
        send_user "FOUT: Verbinding onverwacht verbroken voor inloggen\n"
        exit 1
    }
}

expect {
    "Authentication failed" {
        send_user "FOUT: Ongeldige inloggegevens\n"
        exit 2
    }
    -re {[#>]\s*$} {
        send -- "show running-config summary\r"
    }
    timeout {
        send_user "FOUT: Geen shellprompt ontvangen na login\n"
        exit 124
    }
}

log_user 1
expect {
    -re {[#>]\s*$} {
        send -- "exit\r"
    }
    timeout {
        send_user "FOUT: Timeout tijdens opdrachtuitvoer\n"
        exit 124
    }
}
expect eof
EOF
```

## Voorbeeld

```text output
$ DEVICE_HOST=10.20.0.5 DEVICE_USER=beheer DEVICE_PASS="<GEHEIM>" ./switch-summary.sh
show running-config summary
Hostname: sw-core-01
VLANs active: 14
Uptime: 142 days, 6 hours
sw-core-01#
```

## Veelvoorkomende fouten

- **Wachtwoord zichtbaar in proceslijst**: Wie `expect script.exp "$PASS"` gebruikt, maakt het wachtwoord zichtbaar voor andere gebruikers via `ps -ef`. Gebruik altijd omgevingsvariabelen (`$env(...)`) of een beveiligd bestand met rechten `0600`.
- **Vergeten `\r` bij `send`**: Interactieve terminals verwachten een carriage return (`\r`), geen losse `\n`. Zonder `\r` blijft het doelprogramma eindeloos op Enter wachten.
- **Geen `timeout`- en `eof`-tak**: Zonder expliciete `timeout`-afhandeling lijkt een mislukte prompt soms toch met exitcode `0` te eindigen zodra de standaard 10 seconden verlopen zijn.
- **`expect` inzetten waar betere tools bestaan**: Voor standaard Linux-servers met SSH gebruik je SSH-sleutels of Ansible; voor `apt` gebruik je `DEBIAN_FRONTEND=noninteractive apt-get -y`. `expect` blijft kwetsbaar als een fabrikant een prompttekst verandert.

## Controle achteraf

Verifieer dat `expect` geïnstalleerd is, test het foutpad met een niet-bereikbare host (moet exitcode `124` of `1` geven) en controleer dat het wachtwoord niet in de uitvoer verschijnt.

```bash safe
command -v expect
expect -v
shellcheck switch-summary.sh
```

---
id: auto-bash-find-exec-null-spaties
title: Bestandsnamen met spaties en speciale tekens veilig verwerken
category: automatisering
subcategory: Bash
description: Bestanden met spaties, aanhalingstekens of regelafbrekingen zonder fouten verwerken met find -print0, xargs -0, find -exec en read -r -d ''.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, Linux, GNU findutils]
tags: [Bash, find, print0, xargs, null-byte, spaties, bestandsnamen, read, veiligheid]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-xargs-parallel-batchverwerking, bash-scriptbasis, auto-bash-parameter-expansion-recepten, auto-bash-process-substitution-pipes]
status: practice
errorcodes: []
source: GNU Findutils Manual | https://www.gnu.org/software/findutils/manual/html_mono/find.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een klassieke fout in Linux-scripts is `for f in $(find /data -name '*.log')` of `ls | while read f`. Zodra een map of bestandsnaam een spatie, tab, apostrof of zelfs een newline bevat, breekt het pad in stukken. In het ergste geval verwijdert of wijzigt het script daardoor de verkeerde bestanden. Omdat de NUL-byte (`\0`) het enige teken is dat in POSIX-bestandspaden nooit kan voorkomen, vormen `-print0`, `xargs -0` en `read -r -d ''` de enige volledig waterdichte methode.

## Kernonderdelen en opties

| Patroon | Mechanisme | Beste toepassing |
| --- | --- | --- |
| `find ... -exec cmd {} +` | Geeft paden direct als argumentenlijst door (zonder shell-splitsing) | Eenvoudige, snelle batchbewerkingen zonder extra tools |
| `find ... -exec cmd {} \;` | Start `cmd` apart voor elk gevonden bestand | Wanneer het doelcommando slechts één bestand per aanroep accepteert |
| `find ... -print0 \| xargs -0` | Scheidt paden met NUL-bytes en verwerkt in batches | Parallelle verwerking (`xargs -0 -P 4`) of complexe commando's |
| `while IFS= read -r -d '' f; do ... done < <(find ... -print0)` | Leest NUL-gescheiden paden één voor één in de hoofdshell | Wanneer je Bash-logica, tellers of arrays per bestand nodig hebt |
| `--` na opties (`rm -- "$f"`, `mv -- "$f" ...`) | Markeert einde van opties | Voorkomt dat een bestandsnaam die begint met `-` als vlag wordt gezien |

## Stappenplan en voorbeeldscript

### Stap 1: Snel en veilig verwerken met `find -exec ... +` en `xargs -0`

Gebruik `-exec ... +` als je één standaardcommando wilt draaien, of `-print0 | xargs -0` wanneer je parallel wilt werken.

```bash safe
# Voorbeeld 1: Controleer SHA256-hashes van alle PDF's, ongeacht spaties of quotes
find /srv/documenten -type f -name '*.pdf' -exec sha256sum -- {} +

# Voorbeeld 2: Comprimeer oude logbestanden parallel met 4 workers
find /var/log/archief -type f -name '*.log' -mtime +7 -print0 |
    xargs -0 -r -n 1 -P 4 gzip --
```

De vlag `-r` (`--no-run-if-empty`) bij GNU `xargs` zorgt ervoor dat `gzip` niet met een foutmelding wordt gestart als `find` nul bestanden vindt.

### Stap 2: Volledige Bash-logica per bestand met `read -r -d ''`

Wanneer je per bestand paden wilt aanpassen, loggen of totalen wilt bijhouden, gebruik je `IFS= read -r -d ''` gekoppeld aan Process Substitution.

```bash change
#!/usr/bin/env bash
set -euo pipefail

bronmap="${1:?Geef een bronmap op}"
aantal=0
totaal_bytes=0

while IFS= read -r -d '' bestand; do
    grootte="$(stat -c '%s' -- "$bestand")"
    aantal=$(( aantal + 1 ))
    totaal_bytes=$(( totaal_bytes + grootte ))

    # Voorbeeld: maak bestand alleen-lezen voor groep en anderen
    chmod o-w -- "$bestand"
    printf 'Verwerkt (%s bytes): %s\n' "$grootte" "$bestand"
done < <(find "$bronmap" -type f -name '*.conf' -print0)

printf 'Samenvatting: %d bestanden, %d bytes totaal\n' "$aantal" "$totaal_bytes"
```

## Voorbeeld

```text output
$ ./verwerk-configs.sh "/tmp/test map"
Verwerkt (412 bytes): /tmp/test map/klant A/app 'prod'.conf
Verwerkt (128 bytes): /tmp/test map/-vreemde-naam.conf
Samenvatting: 2 bestanden, 540 bytes totaal
```

## Veelvoorkomende fouten

- **`for f in $(find ...)` gebruiken**: Command substitution splitst altijd op `IFS` (spaties, tabs, newlines) én voert pathname expansion (`*`) uit. Gebruik deze constructie nooit voor bestandsnamen.
- **Vergeten van `-r` of `IFS=` bij `read`**: Zonder `-r` interpreteert `read` backslashes (`\`) als escape-tekens; zonder `IFS=` stript `read` voorloop- en naloopspaties van bestandsnamen.
- **Geen `--` vóór `"$bestand"`**: Een bestand met de naam `-rf` of `-v.conf` wordt zonder `--` door `rm`, `chmod` of `stat` als commandoregeloptie gelezen.
- **Vergeten quotes rond `"$bestand"`**: Ook al leest `read -d ''` het pad exact in, zonder dubbele aanhalingstekens bij het gebruik valt het pad alsnog uit elkaar.

## Controle achteraf

Maak een tijdelijke testmap met bewust lastige bestandsnamen (spaties, apostrofs en een voorloopstreepje) en controleer of je script ze foutloos verwerkt.

```bash safe
testmap="$(mktemp -d)"
touch -- "$testmap/klant rapport.conf" "$testmap/app 'v2'.conf" "$testmap/-leading-dash.conf"
./verwerk-configs.sh "$testmap"
rm -rf -- "$testmap"
```

---
id: auto-bash-awk-meerdere-bestanden-join
title: Meerdere tekst- of CSV-bestanden combineren en kruisvergelijken met awk
category: automatisering
subcategory: Bash
description: Twee of meer tekst- of CSV-bestanden razendsnel koppelen, verrijken of vergelijken met het awk-patroon NR==FNR zonder ze vooraf te sorteren.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, awk, Linux]
tags: [awk, NR==FNR, CSV, join, kruisvergelijking, tekstverwerking, rapportage, Linux]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-tekstverwerking-awk-sed-cut, auto-bash-associative-arrays-tellertabellen, auto-bash-process-substitution-pipes, bash-scriptbasis]
status: practice
errorcodes: []
source: GNU Awk User's Guide | https://www.gnu.org/software/gawk/manual/html_node/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In systeem- en cloudbeheer moet je regelmatig twee lijsten naast elkaar leggen: bijvoorbeeld een CMDB-export met servereigenaren en een lijst met openstaande patches, of een gebruikerslijst uit Active Directory tegenover een licentie-export. Het standaardcommando `join` vereist dat beide bestanden eerst exact gesorteerd zijn. Met `awk` en de voorwaarde `NR==FNR` laad je het eerste bestand in een associatieve tabel in het geheugen en koppel of vergelijk je het tweede bestand in één vloeiende doorgang, ongeacht de sorteervolgorde.

## Kernonderdelen en opties

| Onderdeel | Betekenis | Gebruik in multi-file `awk` |
| --- | --- | --- |
| `NR` | Totaal regelnummer over alle invoerbestanden samen | Blijft doorlopen na het eerste bestand |
| `FNR` | Regelnummer binnen het huidige invoerbestand | Begint bij elk nieuw bestand weer op `1` |
| `NR == FNR` | Alleen waar tijdens het lezen van het **eerste** bestand | Laadt sleutel-waardeparen in een array; gevolgd door `next` |
| `ARGIND` (GNU `awk`) | Index van het huidige bestand (`1`, `2`, `3`) | Handig bij 3 of meer bestanden of als bestand 1 leeg kan zijn |
| `-F','` / `-v OFS=','` | Stelt invoer- en uitvoerscheidingsteken in | Onmisbaar voor CSV- en puntkomma-bestanden |
| `key in map` | Controleert of een sleutel in het eerste bestand voorkwam | Basis voor inner join, left join en verschilrapporten |

## Stappenplan en voorbeeldscript

Stel dat `eigenaren.csv` het formaat `hostname,team,omgeving` heeft en `patches.csv` het formaat `hostname,aantal_updates`. Het onderstaande script voert een *left join* uit om elke server met updates te verrijken met team en omgeving, en markeert servers die in de CMDB ontbreken.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

cmdb_bestand="${1:?Geef pad naar eigenaren.csv op}"
patch_bestand="${2:?Geef pad naar patches.csv op}"

awk -F',' -v OFS=',' '
    # Verwijder eventuele Windows CRLF-regelafbrekingen
    { sub(/\r$/, "") }

    # Bestand 1: laad CMDB-gegevens in geheugen (sla kopregel over)
    NR == FNR {
        if (FNR == 1) next
        team[$1] = $2
        omgeving[$1] = $3
        next
    }

    # Bestand 2: verwerk patchlijst en voeg CMDB-kolommen toe
    FNR == 1 {
        print "hostname", "aantal_updates", "team", "omgeving"
        next
    }
    {
        host = $1
        updates = $2
        if (host in team) {
            print host, updates, team[host], omgeving[host]
        } else {
            print host, updates, "ONBEKEND", "ONBEKEND"
        }
    }
' "$cmdb_bestand" "$patch_bestand"
```

Wil je juist een *anti-join* (alleen servers tonen die wél in `patches.csv` staan maar niet in `eigenaren.csv`), vervang het `if/else`-blok dan door `if (!(host in team)) print host, updates`.

## Voorbeeld

```text output
$ ./join-cmdb-patches.sh eigenaren.csv patches.csv
hostname,aantal_updates,team,omgeving
web01,12,Platform,Productie
db01,4,Database,Productie
legacy09,27,ONBEKEND,ONBEKEND
```

## Veelvoorkomende fouten

- **Leeg eerste bestand breekt `NR == FNR`**: Als het eerste bestand 0 regels bevat, is `NR == FNR` nog steeds waar voor het tweede bestand! Controleer vooraf met `[[ -s "$cmdb_bestand" ]]` of gebruik in GNU `awk` de controle `ARGIND == 1`.
- **Windows-regelafbrekingen (`\r\n`)**: Een verborgen `\r` aan het einde van het laatste veld zorgt ervoor dat matches falen of uitvoer verspringt. Strip altijd eerst met `sub(/\r$/, "")`.
- **Vergeten van `next` in het eerste blok**: Zonder `next` voert `awk` voor elke regel van het eerste bestand óók de code voor het tweede bestand uit.
- **CSV met komma's binnen aanhalingstekens**: Standaard `-F','` splitst ook op komma's binnen `"Bedrijf, B.V."`. Gebruik voor complexe gequote CSV liever GNU `awk --csv` (gawk 5.3+) of Python `csv`.

## Controle achteraf

Test het script met twee kleine voorbeeldbestanden inclusief een ontbrekende host en een CRLF-regelafbreking, en controleer het aantal uitvoerregels.

```bash safe
tmp="$(mktemp -d)"
printf 'hostname,team,omgeving\r\nweb01,Platform,Productie\r\ndb01,Database,Productie\r\n' > "$tmp/eigenaren.csv"
printf 'hostname,aantal_updates\nweb01,12\nlegacy09,27\n' > "$tmp/patches.csv"
./join-cmdb-patches.sh "$tmp/eigenaren.csv" "$tmp/patches.csv"
rm -rf "$tmp"
```

---
id: auto-bash-dialog-whiptail-menu-scripts
title: Interactieve beheermenu's en bevestigingsdialogen bouwen met whiptail en select
category: automatisering
subcategory: Bash
description: Gebruiksvriendelijke terminalmenu's, invoervakken en bevestigingsdialogen bouwen in Bash met whiptail of de ingebouwde select-lus, inclusief veilige afhandeling van Annuleren.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, whiptail, Linux]
tags: [Bash, whiptail, dialog, select, menu, TUI, interactief, beheerscript]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-case-argumenten-controles-veilig, bash-functies-arrays-getopts, bash-scriptbasis, auto-bash-expect-interactieve-prompts]
status: practice
errorcodes: []
source: Newt / Whiptail Manual Page | https://linux.die.net/man/1/whiptail | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor servicedesk- of eerstelijnsbeheerders zijn losse CLI-commando's met tientallen vlaggen foutgevoelig. Met een overzichtelijk terminalmenu voorkom je typefouten en dwing je een expliciete bevestiging af vóór ingrijpende acties zoals het herstarten van diensten of het legen van caches. Met `whiptail` (standaard aanwezig op Debian en Ubuntu) bouw je strakke tekstuele dialogen; met de ingebouwde `select`-lus van Bash heb je een lichtgewicht fallback zonder externe afhankelijkheden.

## Kernonderdelen en opties

| Onderdeel | Type dialoog | Uitvoer / gedrag |
| --- | --- | --- |
| `whiptail --menu` | Keuzemenu met tag en omschrijving | Gekozen tag verschijnt op `stderr` (gebruik `3>&1 1>&2 2>&3`) |
| `whiptail --yesno` | Bevestigingsvraag (Ja / Nee) | Exitcode `0` bij Ja, `1` bij Nee, `255` bij `Esc` |
| `whiptail --inputbox` | Tekstinvoer met optionele standaardwaarde | Ingevoerde tekst op `stderr` |
| `whiptail --passwordbox` | Gemaskeerde wachtwoordinvoer | Toont geen tekens; waarde via `stderr` afvangen |
| `whiptail --checklist` | Meerdere opties aanvinken | Geeft gequote tags terug |
| Bash `select` | Ingebouwd genummerd keuzemenu | Vereist geen extra pakketten; gebruikt `PS3` als prompt |

## Stappenplan en voorbeeldscript

Omdat `whiptail` de gebruikersinterface op `stdout` tekent en de gekozen waarde naar `stderr` schrijft, wissel je bestandsdescriptors om met `3>&1 1>&2 2>&3`. Het onderstaande script biedt een beheermenu met automatische fallback naar `select` als `whiptail` niet geïnstalleerd is, en vraagt vóór elke wijziging om bevestiging.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

# Controleer of het script interactief op een terminal draait
if [[ ! -t 0 || ! -t 1 ]]; then
    echo "FOUT: Dit menu vereist een interactieve terminal (TTY)." >&2
    exit 1
fi

kies_actie_whiptail() {
    local keuze
    if keuze="$(whiptail --title "Serverbeheer" \
        --menu "Kies een onderhoudsactie:" 15 60 4 \
        "status"  "Toon status van nginx en postgresql" \
        "reload"  "Herlaad nginx-configuratie veilig" \
        "disk"    "Controleer schijfgebruik boven 80%" \
        "stop"    "Menu afsluiten" \
        3>&1 1>&2 2>&3)"; then
        printf '%s\n' "$keuze"
    else
        printf 'stop\n'
    fi
}

kies_actie_select() {
    local PS3="Maak een keuze (1-4): "
    local optie
    select optie in status reload disk stop; do
        if [[ -n "${optie:-}" ]]; then
            printf '%s\n' "$optie"
            return 0
        fi
        echo "Ongeldige keuze, probeer opnieuw." >&2
    done
}

bevestig() {
    local vraag="$1"
    if command -v whiptail >/dev/null 2>&1; then
        whiptail --title "Bevestiging" --yesno "$vraag" 10 58
    else
        local antwoord
        read -r -p "$vraag [j/N]: " antwoord
        [[ "${antwoord,,}" == "j" ]]
    fi
}

while true; do
    if command -v whiptail >/dev/null 2>&1; then
        actie="$(kies_actie_whiptail)"
    else
        actie="$(kies_actie_select)"
    fi

    case "$actie" in
        status)
            systemctl is-active nginx postgresql || true
            ;;
        reload)
            if bevestig "Weet je zeker dat je nginx wilt herladen?"; then
                nginx -t && systemctl reload nginx
            fi
            ;;
        disk)
            df -hP | awk 'NR==1 || int($5) >= 80'
            ;;
        stop)
            echo "Beheermenu afgesloten."
            break
            ;;
    esac
done
```

## Voorbeeld

```text output
$ ./beheermenu.sh
1) status
2) reload
3) disk
4) stop
Maak een keuze (1-4): 3
Filesystem      Size  Used Avail Use% Mounted on
/dev/sda1        50G   42G  5.4G  89% /var
Maak een keuze (1-4): 4
Beheermenu afgesloten.
```

## Veelvoorkomende fouten

- **Vergeten van `3>&1 1>&2 2>&3`**: Zonder descriptor-omwisseling blijft `keuze=$(whiptail ...)` leeg omdat `whiptail` de gebruikerskeuze naar `stderr` schrijft terwijl command substitution alleen `stdout` opvangt.
- **Annuleren breekt script af onder `set -e`**: Klikt de gebruiker op Cancel of `Esc`, dan geeft `whiptail` exitcode `1` of `255` terug. Vang de aanroep altijd op in een `if`-statement of met `||`.
- **Uitvoeren in cron of CI/CD**: Een interactief menu in een niet-interactieve sessie blijft hangen of faalt direct. Controleer altijd met `[[ -t 0 && -t 1 ]]` of er een TTY aanwezig is.
- **Te klein terminalvenster**: Wanneer de opgegeven hoogte of breedte groter is dan het huidige terminalvenster, weigert `whiptail` te tekenen. Gebruik `0 0` voor automatische schaling of bescheiden maten (bijv. `15 60`).

## Controle achteraf

Controleer de syntaxis met `shellcheck`, test zowel de `whiptail`-weergave als de Annuleren-knop (`Esc`), en verifieer dat niet-interactieve aanroep netjes met exitcode `1` stopt.

```bash safe
command -v whiptail || echo "whiptail niet gevonden; select-fallback actief"
shellcheck beheermenu.sh
./beheermenu.sh < /dev/null || echo "Niet-interactieve aanroep correct geweigerd"
```

---
id: auto-bash-debuggen-set-x-ps4-trap
title: Bash-scripts professioneel debuggen met set -x, PS4 en ERR-traps
category: automatisering
subcategory: Bash
description: Complexe Bash-scripts gericht foutzoeken met uitgebreide PS4-tracing, tijdstempels, regelnummers, aparte trace-logs en ERR-traps met functiestack.
kind: troubleshooting
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [Bash, debugging, set-x, PS4, ERR-trap, BASH_XTRACEFD, FUNCNAME, LINENO, troubleshooting]
wp: [P2-K1-W2, B1-K3-W2]
related: [bash-script-signalen-opruimen-trap, bash-shellcheck-testen-kwaliteit, auto-test-bats-core-bash-unit-tests, auto-bash-coproc-background-wait]
status: practice
errorcodes: []
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard `bash -x script.sh` toont een muur aan `+`-regels zonder context: je ziet niet welk bestand, welke functie of welk regelnummer een fout veroorzaakte, en de debugregels lopen door je normale `stderr`-uitvoer heen. Door `PS4` aan te passen met bestandsnaam, regelnummer en functienaam, `BASH_XTRACEFD` naar een apart logbestand te sturen en een `ERR`-trap met stacktrace toe te voegen, vind je fouten in grote productiescripts binnen enkele seconden.

## Kernonderdelen en opties

| Onderdeel | Werking | Praktisch voordeel |
| --- | --- | --- |
| `set -x` / `set +x` | Zet execution tracing lokaal aan of uit | Trace alleen het verdachte codeblok in plaats van het hele script |
| `PS4` | Promptprefix voor elke regel van `set -x` | Toont `${BASH_SOURCE[0]}:${LINENO}:${FUNCNAME[0]:-main}()` |
| `BASH_XTRACEFD` | File descriptor waar `set -x` naartoe schrijft (Bash 4.1+) | Houdt `stdout`/`stderr` schoon door trace naar een bestand te leiden |
| `set -E` (`errtrace`) | Zorgt dat `ERR`-traps ook binnen functies en subshells werken | Zonder `-E` wordt een `ERR`-trap in functies overgeslagen |
| `trap '...' ERR` | Voert een foutafhandelaar uit zodra een commando met exitcode != 0 eindigt | Logt exacte regel, commando en callstack |
| `bash -n script.sh` | Controleert alleen syntaxis zonder commando's uit te voeren | Snelle eerste controle vóór het draaien |

## Stappenplan en voorbeeldscript

Onderstaand sjabloon schakelt uitgebreide tracing alleen in wanneer `DEBUG=1` wordt meegegeven, stuurt de trace via `BASH_XTRACEFD` naar een apart logbestand en print bij elke onverwachte fout een duidelijke stacktrace.

```bash safe
#!/usr/bin/env bash
set -Eeuo pipefail

# Uitgebreide trace-opmaak: bestandsnaam, regelnummer en functienaam
export PS4='+ [${BASH_SOURCE[0]##*/}:${LINENO}:${FUNCNAME[0]:-main}] '

if [[ "${DEBUG:-0}" == "1" ]]; then
    trace_log="/tmp/debug-${0##*/}-$$.log"
    exec 9>"$trace_log"
    export BASH_XTRACEFD=9
    set -x
fi

on_error() {
    local exit_code=$?
    local regel=$1
    local commando=$2
    printf 'FOUT: commando "%s" faalde op regel %s (exitcode %d)\n' \
        "$commando" "$regel" "$exit_code" >&2

    # Toon de volledige aanroepstack
    local i
    for (( i = 1; i < ${#FUNCNAME[@]}; i++ )); do
        printf '  in %s() (%s:%s)\n' \
            "${FUNCNAME[$i]}" "${BASH_SOURCE[$i]}" "${BASH_LINENO[$((i - 1))]}" >&2
    done
    exit "$exit_code"
}
trap 'on_error "$LINENO" "$BASH_COMMAND"' ERR

controleer_pad() {
    local doel="$1"
    test -d "$doel"
}

start_sync() {
    controleer_pad "/niet/bestaande/map"
}

start_sync
```

Let op dat `set -x` nooit ingeschakeld mag staan tijdens het verwerken van wachtwoorden of API-tokens, omdat `xtrace` variabelen na expansie volledig uitschrijft. Schakel tracing rond gevoelige regels expliciet uit met `{ set +x; } 2>/dev/null`.

## Voorbeeld

```text output
$ DEBUG=1 ./sync-debug.sh
FOUT: commando "test -d "$doel"" faalde op regel 32 (exitcode 1)
  in controleer_pad() (./sync-debug.sh:36)
  in start_sync() (./sync-debug.sh:39)
  in main() (./sync-debug.sh:0)

$ cat /tmp/debug-sync-debug.sh-21450.log
+ [sync-debug.sh:29:main] trap 'on_error "$LINENO" "$BASH_COMMAND"' ERR
+ [sync-debug.sh:39:main] start_sync
+ [sync-debug.sh:36:start_sync] controleer_pad /niet/bestaande/map
+ [sync-debug.sh:31:controleer_pad] local doel=/niet/bestaande/map
+ [sync-debug.sh:32:controleer_pad] test -d /niet/bestaande/map
```

## Veelvoorkomende fouten

- **Dubbele quotes rond `PS4`**: Als je `PS4="+ [${LINENO}] "` met dubbele aanhalingstekens zet, wordt `$LINENO` één keer tijdens de toekenning geëxpandeerd en toont elke trace-regel hetzelfde getal. Gebruik altijd enkele aanhalingstekens (`'...'`).
- **Geheimen lekken via `set -x`**: Bij `curl -H "Authorization: Bearer $API_TOKEN"` logt `set -x` de volledige tokenwaarde. Gebruik `set +x` rond geheime stappen of laad headers vanuit een bestand met rechten `0600`.
- **Vergeten van `set -E` bij een `ERR`-trap**: Zonder `set -E` (`set -o errtrace`) erven functies de `ERR`-trap niet, waardoor fouten binnen functies stilzwijgend zonder stacktrace eindigen.
- **`$?` overschrijven in de trap-functie**: Sla `local exit_code=$?` altijd op als allereerste regel in de trap-functie, nog vóór `echo` of `printf`.

## Controle achteraf

Voer eerst een droge syntaxischeck en ShellCheck uit, en test het script met `DEBUG=1` om te bevestigen dat de trace netjes in het aparte logbestand belandt.

```bash safe
bash -n sync-debug.sh
shellcheck sync-debug.sh
DEBUG=1 ./sync-debug.sh || echo "Foutafhandeling succesvol getest"
```

---
id: auto-bash-envsubst-config-templates
title: Configuratiebestanden genereren met envsubst zonder variabelen te legen
category: automatisering
subcategory: Bash
description: Nginx-, systemd- en applicatieconfiguraties veilig genereren vanuit sjablonen met envsubst en een expliciete variabelelijst, gecombineerd met atomair schrijven.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, GNU gettext, Linux]
tags: [envsubst, templates, configuratie, nginx, atomair, mktemp, variabelen, provisioning]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-atomair-schrijven-mktemp-mv, auto-bash-parameter-expansion-recepten, bash-script-signalen-opruimen-trap, bash-scriptbasis]
status: practice
errorcodes: []
source: GNU gettext Manual | https://www.gnu.org/software/gettext/manual/html_node/envsubst-Invocation.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het automatisch uitrollen van diensten zoals Nginx, systemd-units of Docker-configuraties wil je één sjabloonbestand per omgeving invullen met de juiste hostnaam, poort of backend-URL. Het hulpprogramma `envsubst` (uit `gettext-base`) vervangt omgevingsvariabelen direct en betrouwbaar. Zonder extra voorzorg vervangt `envsubst` echter álle `$variabelen` in het bestand — waardoor bijvoorbeeld Nginx-variabelen zoals `$host` en `$remote_addr` per ongeluk leeg worden gemaakt. Met een expliciete allowlist voorkom je dit volledig.

## Kernonderdelen en opties

| Onderdeel | Werking | Waarom belangrijk |
| --- | --- | --- |
| `envsubst < tpl > out` | Vervangt elke `$VAR` en `${VAR}` uit het sjabloon | Gevaarlijk bij bestanden die eigen `$`-variabelen bevatten |
| `envsubst '$APP_HOST $APP_PORT'` | Vervangt **uitsluitend** de opgesomde variabelen | Laat Nginx-variabelen (`$uri`, `$host`, `$remote_addr`) intact |
| `envsubst --variables` | Toont welke variabelen in een sjabloonstring voorkomen | Handig voor controle vóór generatie |
| `export VAR` | Maakt variabele zichtbaar voor het kindproces `envsubst` | Lokale Bash-variabelen zonder `export` worden als leeg gezien |
| `mktemp` + `mv` | Schrijft eerst naar tijdelijk bestand en vervangt daarna atomair | Voorkomt half geschreven configuratiebestanden bij een fout |

## Stappenplan en voorbeeldscript

### Stap 1: Maak een sjabloonbestand (`app.conf.tmpl`)

Gebruik herkenbare, geëxporteerde variabelen in hoofdletters voor je eigen invulvelden, terwijl Nginx-variabelen in kleine letters ongemoeid blijven.

```text
server {
    listen ${APP_PORT};
    server_name ${APP_DOMAIN};

    location / {
        proxy_pass http://${BACKEND_HOST}:${BACKEND_PORT};
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### Stap 2: Genereer en valideer de configuratie atomair

Het script controleert eerst of alle vereiste variabelen gezet zijn, geeft een strikte allowlist in enkele aanhalingstekens mee aan `envsubst` en vervangt het doelbestand pas na een geslaagde controle.

```bash change
#!/usr/bin/env bash
set -euo pipefail

sjabloon="${1:?Geef pad naar sjabloonbestand op}"
doelbestand="${2:?Geef pad naar doelconfiguratie op}"

# Controleer verplichte waarden en exporteer ze voor envsubst
export APP_PORT="${APP_PORT:-80}"
export APP_DOMAIN="${APP_DOMAIN:?Stel APP_DOMAIN in}"
export BACKEND_HOST="${BACKEND_HOST:?Stel BACKEND_HOST in}"
export BACKEND_PORT="${BACKEND_PORT:-8080}"

# Enkelvoudige aanhalingstekens zijn cruciaal zodat Bash ze niet zelf expandeert
toegestane_vars='${APP_PORT} ${APP_DOMAIN} ${BACKEND_HOST} ${BACKEND_PORT}'

doelmap="$(dirname -- "$doelbestand")"
tmpbestand="$(mktemp "${doelmap}/.config.XXXXXX")"
trap 'rm -f -- "$tmpbestand"' EXIT

envsubst "$toegestane_vars" < "$sjabloon" > "$tmpbestand"

# Controleer of er geen onvervangen placeholders in hoofdletters achterbleven
if grep -qE '\$\{[A-Z0-9_]+\}' "$tmpbestand"; then
    echo "FOUT: Onvervangen placeholder gevonden in gegenereerde configuratie." >&2
    exit 1
fi

chmod 0644 -- "$tmpbestand"
mv -- "$tmpbestand" "$doelbestand"
trap - EXIT

printf 'Configuratie veilig geschreven naar %s\n' "$doelbestand"
```

## Voorbeeld

```text output
$ APP_DOMAIN=portaal.voorbeeld.nl BACKEND_HOST=127.0.0.1 ./render-config.sh app.conf.tmpl /etc/nginx/conf.d/portaal.conf
Configuratie veilig geschreven naar /etc/nginx/conf.d/portaal.conf

$ grep -E 'server_name|proxy_pass|Host' /etc/nginx/conf.d/portaal.conf
    server_name portaal.voorbeeld.nl;
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
```

## Veelvoorkomende fouten

- **Dubbele aanhalingstekens rond de variabelelijst**: Schrijf je `envsubst "$APP_DOMAIN"`, dan vult Bash de waarde al in en krijgt `envsubst` de domeinnaam in plaats van de tekenreeks `$APP_DOMAIN`. Gebruik altijd enkele aanhalingstekens: `envsubst '$APP_DOMAIN'`.
- **Variabele vergeten te exporteren**: `APP_PORT=80` zonder `export` is alleen bekend binnen Bash zelf, niet in het kindproces `envsubst`. Daardoor wordt `${APP_PORT}` stilzwijgend door een lege string vervangen.
- **Geen allowlist bij Nginx/Apache/systemd**: Zonder allowlist maakt `envsubst` alle `$host`, `$uri` en `$request_uri` leeg, wat leidt tot kapotte proxy-headers of een syntactisch ongeldige configuratie.
- **Rechtstreeks over het doelbestand schrijven**: `envsubst ... < "$doel" > "$doel"` leegt het bestand vóórdat `envsubst` het kan lezen. Gebruik altijd een apart sjabloon en een tijdelijk bestand met `mktemp` + `mv`.

## Controle achteraf

Controleer of `envsubst` beschikbaar is (pakket `gettext-base` op Debian/Ubuntu of `gettext` op RHEL/AlmaLinux) en verifieer dat Nginx-variabelen behouden zijn gebleven.

```bash safe
command -v envsubst
shellcheck render-config.sh
grep -F '$host' /etc/nginx/conf.d/portaal.conf
nginx -t
```
