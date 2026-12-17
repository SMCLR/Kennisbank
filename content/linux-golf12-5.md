---
id: lnx12-sysctl-netwerk-tcp-bbr-tuning
title: Netwerkprestaties optimaliseren met sysctl en TCP BBR congestion control
category: linux
subcategory: Kernel & Performance
description: Activeer TCP BBR congestion control en stem Linux-netwerkbuffers via sysctl af voor hogere doorvoer en lagere latency.
kind: procedure
platform: Linux (kernel 4.9+)
difficulty: gemiddeld
tech: [Linux, sysctl, TCP BBR, netwerk]
tags: [sysctl, bbr, tcp, netwerk, tuning, kernel, latency]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-sysctl-vm-swappiness-dirty-ratio, lnx12-vmstat-sar-sysstat-historie-analyse]
status: unverified
errorcodes: []
---

## Situatie

Op Linux-servers met veel gelijktijdige verbindingen of WAN-verbindingen met hogere latency (zoals VPN-tunnels, CDN-origins of cloud-replicatie) kan het standaard congestion-control-algoritme (`cubic`) de beschikbare bandbreedte onderbenutten bij licht pakketverlies. Met **TCP BBR** (Bottleneck Bandwidth and Round-trip propagation time) en ruimer afgestelde socketbuffers via `sysctl` haal je stabielere doorvoer en kortere wachttijden.

## Huidige netwerkinstellingen controleren

Controleer eerst welke kernelversie actief is (BBR vereist Linux kernel 4.9 of nieuwer), welke congestion-control-algoritmes beschikbaar zijn en welke queueing discipline (`qdisc`) standaard wordt gebruikt.

```bash safe
uname -r
sysctl net.ipv4.tcp_available_congestion_control
sysctl net.ipv4.tcp_congestion_control
sysctl net.core.default_qdisc
```

Voorbeelduitvoer:

```output
6.1.0-21-amd64
net.ipv4.tcp_available_congestion_control = reno cubic
net.ipv4.tcp_congestion_control = cubic
net.core.default_qdisc = fq_codel
```

Als `bbr` nog niet in `tcp_available_congestion_control` staat, controleer je of de kernelmodule `tcp_bbr` geladen kan worden:

```bash change admin
sudo modprobe tcp_bbr
lsmod | grep bbr
```

Voorbeelduitvoer:

```output
tcp_bbr                20480  0
```

> [!INFO] BBR werkt het best in combinatie met de queueing discipline `fq` (Fair Queue), omdat `fq` packet pacing ondersteunt op basis van de geschatte bandbreedte.

## Sysctl-configuratie voor BBR en socketbuffers aanmaken

Plaats eigen aanpassingen altijd in een los bestand onder `/etc/sysctl.d/` met een hoog volgnummer (bijvoorbeeld `99-network-bbr.conf`), zodat pakketupdates `/etc/sysctl.conf` niet overschrijven.

Maak `/etc/sysctl.d/99-network-bbr.conf` aan:

```ini change admin
# Queueing discipline en TCP BBR
net.core.default_qdisc = fq
net.ipv4.tcp_congestion_control = bbr

# Maximale socket receive- en send-buffers (16 MiB)
net.core.rmem_max = 16777216
net.core.wmem_max = 16777216

# TCP autotuning buffers: min default max (bytes)
net.ipv4.tcp_rmem = 4096 87380 16777216
net.ipv4.tcp_wmem = 4096 65536 16777216

# Grotere wachtrij voor inkomende verbindingen en backlog
net.core.somaxconn = 4096
net.core.netdev_max_backlog = 4096
net.ipv4.tcp_max_syn_backlog = 4096

# Voorkom terugval naar slow-start na korte inactiviteit
net.ipv4.tcp_slow_start_after_idle = 0
```

Pas het configuratiebestand direct toe zonder herstart:

```bash change admin
sudo sysctl --system
```

Of laad alleen het nieuwe bestand:

```bash change admin
sudo sysctl -p /etc/sysctl.d/99-network-bbr.conf
```

Zorg dat de module `tcp_bbr` ook na een herstart automatisch wordt geladen als deze niet ingebakken zit in de kernel:

```bash change admin
echo "tcp_bbr" | sudo tee /etc/modules-load.d/bbr.conf
```

## Controleren of BBR actief is

Verifieer eerst de actuele sysctl-waarden:

```bash safe
sysctl net.core.default_qdisc net.ipv4.tcp_congestion_control
```

Voorbeelduitvoer:

```output
net.core.default_qdisc = fq
net.ipv4.tcp_congestion_control = bbr
```

Controleer daarna met `ss -ti` of nieuwe TCP-verbindingen daadwerkelijk `bbr` gebruiken:

```bash safe
ss -ti state established | head -n 10
```

Voorbeelduitvoer:

```output
Recv-Q Send-Q Local Address:Port Peer Address:Port
0      0      10.20.1.15:443     198.51.100.42:51844
	 bbr wscale:7,7 rto:212 rtt:11.42/2.15 mss:1448 pmtu:1500 rcvmss:1448 advmss:1448 cwnd:10
```

> [!LET OP] Bestaande TCP-verbindingen blijven hun oude congestion-control-algoritme gebruiken totdat de verbinding opnieuw wordt opgezet. Alleen nieuwe sockets gebruiken direct `bbr`.

## Veelgemaakte fouten

| Fout | Oorzaak | Oplossing |
|---|---|---|
| `sysctl: setting key "net.ipv4.tcp_congestion_control": No such file or directory` | Module `tcp_bbr` niet geladen of kernel ondersteunt geen BBR | Laad `modprobe tcp_bbr` of controleer kernelconfiguratie (`CONFIG_TCP_CONG_BBR`) |
| Instellingen verdwenen na herstart | Alleen `sysctl -w` uitgevoerd zonder bestand in `/etc/sysctl.d/` | Sla parameters op in `/etc/sysctl.d/99-network-bbr.conf` |
| Hoger geheugengebruik bij duizenden verbindingen | `tcp_rmem`/`tcp_wmem` default-waarde te hoog gezet | Verhoog alleen de derde waarde (`max`), niet de tweede (`default`) tenzij nodig |
| `net.core.default_qdisc = fq` werkt niet op bestaande interface | Interface behoudt oude qdisc tot herstart of handmatige wissel | Gebruik `tc qdisc replace dev eth0 root fq` of herstart de netwerkinterface |

## Terugdraaien

Wil je terug naar de standaardinstellingen (`cubic` en `fq_codel`), verwijder dan het configuratiebestand en herlaad sysctl:

```bash change admin
sudo rm -f /etc/sysctl.d/99-network-bbr.conf
sudo sysctl -w net.core.default_qdisc=fq_codel
sudo sysctl -w net.ipv4.tcp_congestion_control=cubic
```
---
id: lnx12-sysctl-vm-swappiness-dirty-ratio
title: Geheugen- en schijfcachegedrag tunen met vm.swappiness en dirty_ratio
category: linux
subcategory: Kernel & Performance
description: Stem Linux virtual memory af met vm.swappiness, vm.dirty_ratio en vm.dirty_background_ratio om I/O-pieken en onnodig swappen te beperken.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, sysctl, virtual memory, kernel]
tags: [sysctl, swappiness, dirty_ratio, geheugen, swap, page-cache, performance]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-sysctl-netwerk-tcp-bbr-tuning, lnx12-oom-killer-oom-score-adj-voorkomen, lnx12-iostat-iotop-disk-latency-diagnose]
status: unverified
errorcodes: []
---

## Situatie

Linux gebruikt vrij RAM-geheugen agressief als **page cache** om schijfoperaties te versnellen. Bij servers met veel RAM (bijvoorbeeld 64 GB of meer) kunnen de standaardwaarden voor `vm.swappiness` en `vm.dirty_ratio` echter problemen veroorzaken:

- Processen worden naar swap verplaatst terwijl er nog voldoende RAM beschikbaar is voor applicaties.
- De kernel spaart gigabytes aan gewijzigde (*dirty*) pagina's op in RAM en schrijft die plotseling in één grote golf weg, wat merkbare I/O-stalls veroorzaakt.

## Huidige virtual-memory-parameters bekijken

Inspecteer eerst de actuele waarden van het geheugensubsysteem en de hoeveelheid dirty pages in het geheugen:

```bash safe
sysctl vm.swappiness vm.dirty_background_ratio vm.dirty_ratio vm.dirty_background_bytes vm.dirty_bytes vm.vfs_cache_pressure
grep -E '^(Dirty|Writeback|SwapTotal|SwapFree|MemAvailable):' /proc/meminfo
```

Voorbeelduitvoer:

```output
vm.swappiness = 60
vm.dirty_background_ratio = 10
vm.dirty_ratio = 20
vm.dirty_background_bytes = 0
vm.dirty_bytes = 0
vm.vfs_cache_pressure = 100
MemAvailable:   48210432 kB
SwapTotal:       4194300 kB
SwapFree:        4194300 kB
Dirty:             18432 kB
Writeback:             0 kB
```

### Betekenis van de belangrijkste parameters

| Parameter | Standaard | Betekenis |
|---|---|---|
| `vm.swappiness` | `60` | Bepaalt de voorkeur (0–200) van de kernel om anoniem geheugen naar swap te verplaatsen in plaats van page cache vrij te geven |
| `vm.dirty_background_ratio` | `10` | Percentage beschikbaar geheugen waarbij kernel-threads (`flush`) op de achtergrond dirty pages naar schijf beginnen te schrijven |
| `vm.dirty_ratio` | `20` | Percentage waarbij schrijvende applicatieprocessen zelf worden afgeremd totdat dirty pages zijn weggeschreven |
| `vm.dirty_background_bytes` | `0` | Zelfde drempel als `dirty_background_ratio`, maar in exacte bytes (overschrijft de ratio-variant) |
| `vm.dirty_bytes` | `0` | Zelfde drempel als `dirty_ratio`, maar in exacte bytes (overschrijft de ratio-variant) |
| `vm.vfs_cache_pressure` | `100` | Neiging om dentry- en inode-cache vrij te geven; lager (bijv. `50`) houdt bestandsmetadata langer in RAM |

> [!WAARSCHUWING] Zet `vm.swappiness` op databaseservers liever op `1` of `10` in plaats van `0`. Op moderne kernels betekent `0` niet dat swap volledig uit staat, maar de kernel wacht extreem lang met swappen waardoor de OOM Killer eerder kan ingrijpen bij plotselinge geheugenpieken.

## Richtwaarden instellen via /etc/sysctl.d/

Op een server met 64 GB RAM betekent de standaard `vm.dirty_ratio = 20` dat er ruwweg 12 GB aan dirty data in RAM kan ophopen voordat synchrone writeback afdwingt dat schijven bijbenen. Voor servers met veel RAM en gevoelige latency (databases, virtualisatiehosts, bestandsservers) werkt een lagere ratio of een vaste byte-limiet veel voorspelbaarder.

Maak `/etc/sysctl.d/99-vm-tuning.conf` aan:

```ini change admin
# Beperk swappen op applicatie- en databaseservers
vm.swappiness = 10

# Start eerder met asynchroon wegschrijven (bij 5% of vaste bytes)
vm.dirty_background_ratio = 5
vm.dirty_ratio = 10

# Houd inode/dentry-cache iets langer vast bij veel kleine bestanden
vm.vfs_cache_pressure = 50
```

Op systemen met zeer veel RAM (128 GB+) is het vaak beter om `bytes` in plaats van percentages te gebruiken, bijvoorbeeld 256 MiB background en 1 GiB harde grens:

```ini change admin
vm.dirty_background_bytes = 268435456
vm.dirty_bytes = 1073741824
```

> [!LET OP] Je kunt óf de `_ratio`-parameters óf de `_bytes`-parameters gebruiken. Zodra je een niet-nulwaarde instelt voor `vm.dirty_bytes`, zet de kernel `vm.dirty_ratio` automatisch op `0` (en vice versa).

Laad de wijzigingen direct:

```bash change admin
sudo sysctl -p /etc/sysctl.d/99-vm-tuning.conf
```

## Effect monitoren tijdens belasting

Volg tijdens een schrijfintensieve taak live hoe `Dirty` en `Writeback` zich gedragen en of er swap-activiteit (`si`/`so`) ontstaat:

```bash safe
watch -n 1 "grep -E '^(Dirty|Writeback):' /proc/meminfo"
```

Combineer dit met `vmstat 1 10` om swap-in (`si`), swap-out (`so`) en I/O-wait (`wa`) te controleren:

```bash safe
vmstat 1 10
```

## Veelgemaakte fouten

- **Swap volledig uitschakelen zonder geheugenmarge:** Zonder swap kan de kernel zelden gebruikte anonieme pagina's niet uitwijken, waardoor er minder ruimte overblijft voor page cache en OOM-situaties harder toeslaan.
- **`dirty_ratio` lager zetten dan `dirty_background_ratio`:** De achtergrond-flush krijgt dan geen kans om rustig te schrijven voordat applicaties blokkeren. Houd `dirty_background_ratio` altijd lager (meestal de helft) van `dirty_ratio`.
- **Vergeten te testen onder echte belasting:** Te lage `dirty_bytes`-waarden kunnen op trage opslag juist leiden tot meer kleine willekeurige schrijfacties in plaats van efficiënt gebundelde writes.
---
id: lnx12-perf-cpu-bottleneck-flamegraph
title: CPU-knelpunten opsporen op Linux met perf top en perf record
category: linux
subcategory: Kernel & Performance
description: Gebruik Linux perf top, perf record en perf report om exacte functies en kernelpaden te vinden die hoog CPU-gebruik veroorzaken.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, perf, CPU profiling, FlameGraph]
tags: [perf, cpu, profiling, bottleneck, flamegraph, troubleshooting]
wp: [B1-K2-W2, P2-K2-W2]
related: [lnx12-strace-ltrace-systeemaanroepen-debuggen, lnx12-ebpf-bpftrace-live-kernel-inspectie, lnx12-vmstat-sar-sysstat-historie-analyse]
status: unverified
errorcodes: []
---

## Situatie

Met `top` of `htop` zie je welk proces 100% CPU verbruikt, maar niet *welke functie* binnen dat proces of in de Linux-kernel de CPU-tijd opslokt. Met **perf** (onderdeel van de Linux kernel tools) sample je op lage overhead de instructiepointer en call stacks van processen, zowel live als voor latere analyse of FlameGraphs.

## Installatie en rechten controleren

Installeer `perf` passend bij jouw distributie:

```bash change admin
# Debian / Ubuntu
sudo apt update && sudo apt install -y linux-tools-common linux-tools-$(uname -r)

# RHEL / Rocky / AlmaLinux
sudo dnf install -y perf
```

Controleer de waarde van `kernel.perf_event_paranoid`. Standaard vereist systeemwijde profiling rootrechten (of `CAP_PERFMON`):

```bash safe
sysctl kernel.perf_event_paranoid
```

Voorbeelduitvoer:

```output
kernel.perf_event_paranoid = 2
```

> [!INFO] Een waarde van `2` of hoger beperkt niet-root gebruikers tot eigen processen of blokkeert kernel-profiling. Voer `perf` bij incidentonderzoek uit met `sudo` zodat je systeeminstellingen niet blijvend hoeft te versoepelen.

## Live CPU-hotspots bekijken met perf top

Start `perf top` om direct te zien welke functies (zowel user-space `[.]` als kernel-space `[k]`) op dit moment de meeste CPU-cycles verbruiken:

```bash safe admin
sudo perf top -g
```

- `-g`: verzamelt call-graph (stack traces) zodat je ziet welke aanroepende functie de hotspot veroorzaakt.
- Filteren op één proces (PID): `sudo perf top -p 1842`.

Voorbeelduitvoer:

```output
Samples: 14K of event 'cycles:P', 4000 Hz, Event count (approx.): 12948271042
Overhead  Shared Object         Symbol
  28.41%  libcrypto.so.3        [.] sha256_block_data_order_avx2
  14.12%  [kernel]              [k] copy_user_enhanced_fast_string
   9.85%  postgres              [.] HeapTupleSatisfiesVisibility
   5.30%  [kernel]              [k] _raw_spin_lock
```

## Profiling-opname maken met perf record en analyseren

Voor grondige analyse (of om het probleem na een piek rustig te bekijken) neem je gedurende een vaste periode samples op met `perf record`:

```bash change admin
# 30 seconden systeemwijd samplen op 99 Hz met DWARF call-graph
sudo perf record -F 99 -a -g -- sleep 30
```

Wil je alleen één specifiek proces (bijv. PID `2450`) 20 seconden profilen:

```bash change admin
sudo perf record -F 99 -p 2450 -g -- sleep 20
```

> [!TIP] Gebruik een oneven frequentie zoals `99` Hz in plaats van `100` Hz. Daarmee voorkom je dat de sampling-timer precies synchroon loopt met periodieke kernel- of applicatietimers (*lockstep sampling*).

Open het gegenereerde bestand `perf.data` met `perf report`:

```bash safe admin
sudo perf report --stdio --no-children | head -n 35
```

Zonder `--stdio` opent `perf report` een interactieve terminal-interface waarin je met Enter call stacks kunt uitklappen en met `/` kunt zoeken op functienaam.

## Output omzetten voor een FlameGraph

Als je een visuele FlameGraph wilt genereren (bijvoorbeeld met de FlameGraph-scripts van Brendan Gregg op een beheerwerkstation), exporteer je eerst de ruwe stack traces uit `perf.data`:

```bash safe admin
sudo perf script > out.perf
```

Vervolgens kun je `out.perf` met `stackcollapse-perf.pl` en `flamegraph.pl` omzetten naar een interactieve SVG:

```bash change
./stackcollapse-perf.pl out.perf | ./flamegraph.pl > cpu-flamegraph.svg
```

## Veelgemaakte fouten en aandachtspunten

- **Alleen hexadecimale adressen (`0x00007f...`) in plaats van functienamen:** Debugsymbolen ontbreken. Installeer debug-pakketten (`-dbgsym` of `-debuginfo`) voor het betreffende pakket en zorg dat gecompileerde binaries niet gestript zijn (of gecompileerd met `-fno-omit-frame-pointer`).
- **Onvolledige call stacks:** Wanneer binaries zonder frame pointers zijn gecompileerd, werkt `--call-graph dwarf` vaak beter dan standaard `-g`, al kost DWARF iets meer schijfruimte voor `perf.data`:
  ```bash change admin
  sudo perf record -F 99 -p 2450 --call-graph dwarf -- sleep 15
  ```
- **Grote `perf.data`-bestanden op een volle `/`-partitie:** Voer `perf record` uit vanuit `/tmp` of een volume met voldoende vrije ruimte, of gebruik `-o /var/tmp/perf.data` en verwijder het bestand na analyse.
---
id: lnx12-strace-ltrace-systeemaanroepen-debuggen
title: Vastlopende of falende processen debuggen met strace op systeemaanroepen
category: linux
subcategory: Kernel & Performance
description: Spoor ontbrekende bestanden, permissiefouten, netwerk-timeouts en hangende processen op door systeemaanroepen te inspecteren met strace.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, strace, ltrace, syscalls]
tags: [strace, ltrace, syscalls, debuggen, troubleshooting, processen]
wp: [B1-K2-W2, P2-K2-W2]
related: [lnx12-perf-cpu-bottleneck-flamegraph, lnx12-ebpf-bpftrace-live-kernel-inspectie, lnx12-iostat-iotop-disk-latency-diagnose]
status: unverified
errorcodes: []
---

## Situatie

Een service start niet op zonder duidelijke foutmelding, een script hangt zonder CPU te verbruiken, of een applicatie meldt cryptisch `Permission denied` zonder te vertellen welk bestand wordt geopend. Met **`strace`** zie je precies welke systeemaanroepen (*syscalls*) een proces naar de Linux-kernel stuurt en welke foutcodes de kernel teruggeeft.

## Installatie

```bash change admin
# Debian / Ubuntu
sudo apt update && sudo apt install -y strace

# RHEL / Rocky / AlmaLinux
sudo dnf install -y strace
```

## Een nieuw commando starten onder strace

Gebruik `-f` om ook child-processen te volgen en `-e trace=...` om de uitvoer direct te filteren op relevante categorieën zoals bestandsoperaties (`file`) of netwerk (`network`).

```bash safe
strace -f -e trace=file /usr/local/bin/mijn-tool
```

Voorbeelduitvoer:

```output
openat(AT_FDCWD, "/etc/mijn-tool/config.yaml", O_RDONLY) = -1 ENOENT (No such file or directory)
openat(AT_FDCWD, "/var/lib/mijn-tool/state.db", O_RDWR) = -1 EACCES (Permission denied)
```

In twee regels zie je direct de oorzaak: het configuratiebestand ontbreekt (`ENOENT`) en op `state.db` ontbreken schrijfrechten (`EACCES`).

## Koppelen aan een al draaiend (vastgelopen) proces

Als een daemon of script hangt, koppel je `strace` met `-p <PID>` aan het lopende proces. Voeg `-tt` (tijdstempel op microseconden) en `-T` (duur van elke syscall) toe:

```bash safe admin
sudo strace -f -tt -T -p 3104
```

Voorbeelduitvoer van een proces dat wacht op een trage externe verbinding:

```output
14:22:01.104218 connect(5, {sa_family=AF_INET, sin_port=htons(5432), sin_addr=inet_addr("10.10.5.20")}, 16) = -1 ETIMEDOUT (Connection timed out) <127.412031>
```

Stop `strace` met `Ctrl+C`; het gevolgde proces blijft gewoon doorlopen.

## Samenvatting van tijdrovende syscalls met strace -c

Wil je niet elke regel apart lezen, maar snel zien aan welke systeemaanroepen een proces de meeste tijd kwijt is of welke het vaakst falen? Gebruik `-c`:

```bash safe admin
sudo strace -c -f -p 3104
```

Na het indrukken van `Ctrl+C` toont `strace` een overzichtstabel:

```output
% time     seconds  usecs/call     calls    errors syscall
------ ----------- ----------- --------- --------- ----------------
 68.42    1.842105         921      2000           fsync
 19.15    0.515490          42     12200       412 openat
  8.04    0.216501          18     12000           read
  4.39    0.118210          10     11800           close
------ ----------- ----------- --------- --------- ----------------
100.00    2.692306                 38000       412 total
```

Hier valt direct op dat 2000 `fsync`-aanroepen 68% van de tijd kosten en dat 412 `openat`-aanroepen een fout opleveren.

## Handige strace-filters voor de praktijk

| Optie | Doel |
|---|---|
| `-e trace=file` | Alleen bestandsoperaties (`openat`, `stat`, `unlink`, enz.) |
| `-e trace=network` | Alleen netwerk-syscalls (`socket`, `connect`, `sendto`, `recvfrom`) |
| `-e trace=process` | Procesbeheer (`fork`, `clone`, `execve`, `wait4`) |
| `-e status=failed` | Alleen syscalls tonen die een fout teruggeven |
| `-s 256` | Verhoog maximale lengte van getoonde strings (standaard 32 tekens) |
| `-o /tmp/trace.log` | Schrijf uitvoer naar bestand in plaats van terminal |

## Verschil tussen strace en ltrace

Waar `strace` systeemaanroepen richting de **kernel** volgt, volgt **`ltrace`** aanroepen naar **gedeelde gebruikersbibliotheken** (zoals `libc` of `libssl`, bijvoorbeeld `malloc`, `strcmp` of `SSL_connect`):

```bash safe
ltrace -f -e "malloc+free+getenv" /usr/local/bin/mijn-tool
```

> [!WAARSCHUWING] `strace` (en `ltrace`) gebruikt `ptrace`, wat het gevolgde proces bij elke syscall tijdelijk pauzeert. Op drukke productieprocessen (zoals een zwaarbelaste database of webserver) kan dit de prestaties met een factor 10 of meer vertragen. Houd opnames op productie daarom zo kort mogelijk of gebruik eBPF/`bpftrace` voor lage overhead.

## Veelgemaakte fouten

- **`Operation not permitted` bij `strace -p`:** Op veel distributies blokkeert `kernel.yama.ptrace_scope = 1` het koppelen aan willekeurige processen voor gewone gebruikers. Gebruik `sudo`.
- **Afgekapte tekst in buffers:** Standaard toont `strace` maar 32 karakters van `read()`/`write()`-buffers. Gebruik `-s 512` om volledige HTTP-headers, SQL-queries of foutmeldingen te lezen.
- **Vergeten `-f` mee te geven:** Moderne services gebruiken worker-threads of sub-processen; zonder `-f` zie je alleen de parent-thread die meestal stil staat in `epoll_wait` of `futex`.
---
id: lnx12-ebpf-bpftrace-live-kernel-inspectie
title: Live I/O en systeemaanroepen meten met eBPF en bpftrace one-liners
category: linux
subcategory: Kernel & Performance
description: Gebruik bpftrace en eBPF-tools om met minimale overhead live bestandsopeningen, processtarts en schijf-latency op productieservers te meten.
kind: command
platform: Linux (kernel 4.9+)
difficulty: gevorderd
tech: [Linux, eBPF, bpftrace, tracing]
tags: [ebpf, bpftrace, tracing, kernel, latency, performance, observability]
wp: [B1-K2-W2, P2-K2-W2]
related: [lnx12-strace-ltrace-systeemaanroepen-debuggen, lnx12-perf-cpu-bottleneck-flamegraph, lnx12-iostat-iotop-disk-latency-diagnose]
status: unverified
errorcodes: []
---

## Situatie

Op drukke productieservers is `strace` vaak te zwaar omdat `ptrace` elke systeemaanroep onderbreekt. Met **eBPF** (*extended Berkeley Packet Filter*) voer je veilige, door de kernel geverifieerde meetprogramma's direct in de kernel uit met verwaarloosbare overhead. **`bpftrace`** biedt een beknopte scripttaal (vergelijkbaar met `awk`) waarmee je in één regel live kernel-events kunt meten en aggregeren.

## Installatie en basiscontrole

Installeer `bpftrace` (en optioneel `bpfcc-tools` / `bcc-tools` voor kant-en-klare hulpmiddelen zoals `execsnoop` en `biolatency`):

```bash change admin
# Debian / Ubuntu
sudo apt update && sudo apt install -y bpftrace bpfcc-tools

# RHEL / Rocky / AlmaLinux
sudo dnf install -y bpftrace bcc-tools
```

Controleer of `bpftrace` kan draaien en welke tracepoints beschikbaar zijn:

```bash safe admin
sudo bpftrace --version
sudo bpftrace -l 'tracepoint:syscalls:sys_enter_open*'
```

Voorbeelduitvoer:

```output
bpftrace v0.17.0
tracepoint:syscalls:sys_enter_open
tracepoint:syscalls:sys_enter_openat
tracepoint:syscalls:sys_enter_openat2
```

## Praktische bpftrace one-liners

### 1. Live zien welke bestanden worden geopend (`openat`)

Handig om te ontdekken welk proces een specifiek bestand leest of aanmaakt zonder het proces te vertragen:

```bash safe admin
sudo bpftrace -e 'tracepoint:syscalls:sys_enter_openat { printf("%s (PID %d): %s\n", comm, pid, str(args->filename)); }'
```

### 2. Aantal systeemaanroepen per proces tellen

Laat dit enkele seconden lopen en druk op `Ctrl+C` voor een gesorteerd overzicht:

```bash safe admin
sudo bpftrace -e 'tracepoint:raw_syscalls:sys_enter { @[comm] = count(); }'
```

Voorbeelduitvoer na `Ctrl+C`:

```output
@[systemd-journal] = 142
@[sshd] = 318
@[nginx] = 4812
@[postgres] = 19405
```

### 3. Korte processen (`execve`) live volgen

Ideaal wanneer `top` een hoge CPU-belasting laat zien door kortlevende cronjobs of scripts die te snel verdwijnen om in `ps` te zien:

```bash safe admin
sudo bpftrace -e 'tracepoint:syscalls:sys_enter_execve { printf("%-16s PID=%-6d ", comm, pid); join(args->argv); }'
```

### 4. Histogram van blok-I/O-grootte op schijven

Meet in één keer of je workload vooral kleine willekeurige I/O (4 KB) of grote sequentiële blokken (128 KB+) verstuurt:

```bash safe admin
sudo bpftrace -e 'tracepoint:block:block_rq_issue { @bytes = hist(args->bytes); }'
```

Voorbeelduitvoer na `Ctrl+C`:

```output
@bytes:
[4K, 8K)             412 |@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@|
[8K, 16K)             96 |@@@@@@@@@@@@                                        |
[16K, 32K)            31 |@@@                                                 |
[128K, 256K)          14 |@                                                   |
```

### 5. Schijf-I/O-latency meten per blokverzoek (in microseconden)

```bash safe admin
sudo bpftrace -e 'tracepoint:block:block_rq_issue { @start[args->dev, args->sector] = nsecs; } tracepoint:block:block_rq_complete /@start[args->dev, args->sector]/ { @usecs = hist((nsecs - @start[args->dev, args->sector]) / 1000); delete(@start[args->dev, args->sector]); }'
```

## Wanneer gebruik je bpftrace vs. strace vs. perf?

| Tool | Sterk punt | Overhead | Typisch gebruik |
|---|---|---|---|
| `bpftrace` | Aggregaties, histogrammen, specifieke kernel-events live | Zeer laag | Productie-onderzoek naar I/O-latency, korte processen, syscall-tellingen |
| `perf` | CPU-sampling en call stacks | Laag | Welke functie verbruikt CPU-tijd |
| `strace` | Volledige argumenten en returnwaarden van één proces | Hoog | Diep debuggen van één falend commando of testproces |

## Veelgemaakte fouten

- **Kernel headers of BTF ontbreken:** Oudere kernels zonder `CONFIG_DEBUG_INFO_BTF=y` vereisen het pakket `linux-headers-$(uname -r)` om struct-velden te kunnen lezen. Controleer met `ls /sys/kernel/btf/vmlinux` of BTF aanwezig is.
- **Gebruik binnen een unprivileged container:** Voor eBPF zijn `CAP_BPF` en `CAP_PERFMON` (of `CAP_SYS_ADMIN` op oudere kernels) nodig; draai `bpftrace` daarom meestal op de host zelf.
- **Tracepoint-veldnamen verschillen per kernelversie:** Controleer exacte veldnamen van een tracepoint eerst met `sudo bpftrace -lv tracepoint:block:block_rq_issue`.
---
id: lnx12-iostat-iotop-disk-latency-diagnose
title: Schijfvertraging en I/O-knelpunten analyseren met iostat en iotop
category: linux
subcategory: Kernel & Performance
description: Herken schijfverzadiging, hoge wachttijden (await) en schrijfintensieve processen op Linux met iostat en iotop.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, iostat, iotop, sysstat, storage]
tags: [iostat, iotop, disk, io, latency, await, storage, troubleshooting]
wp: [B1-K2-W2, P2-K2-W2]
related: [lnx12-vmstat-sar-sysstat-historie-analyse, lnx12-sysctl-vm-swappiness-dirty-ratio, lnx12-ebpf-bpftrace-live-kernel-inspectie]
status: unverified
errorcodes: []
---

## Situatie

Een Linux-server voelt traag aan en `top` toont een hoog `wa`-percentage (*I/O wait*), terwijl CPU-gebruik in user-space laag is. Om te bepalen of de opslag het knelpunt vormt — en *welk proces* de schijf overbelast — combineer je **`iostat`** (apparaatniveau) met **`iotop`** (procesniveau).

## Benodigde pakketten installeren

```bash change admin
# Debian / Ubuntu
sudo apt update && sudo apt install -y sysstat iotop

# RHEL / Rocky / AlmaLinux
sudo dnf install -y sysstat iotop
```

## Schijfprestaties en latency meten met iostat

Gebruik `iostat -xz 1` voor uitgebreide statistieken (`-x`), zonder inactieve apparaten (`-z`), elke seconde ververst:

```bash safe
iostat -xz 1 5
```

> [!LET OP] De **eerste** tabel van `iostat` toont altijd gemiddelden sinds de laatste herstart van de server. Negeer die eerste meting voor live troubleshooting en kijk vanaf de tweede uitvoer.

Voorbeelduitvoer (vanaf interval 2):

```output
Device            r/s     rkB/s   rrqm/s  %rrqm r_await rareq-sz     w/s     wkB/s   wrqm/s  %wrqm w_await wareq-sz  aqu-sz  %util
nvme0n1         18.00    288.00     0.00   0.00    0.42    16.00  942.00  48230.00    12.00   1.26   34.80    51.20   32.78  98.40
```

### Belangrijkste kolommen interpreteren

| Kolom | Betekenis | Waar let je op? |
|---|---|---|
| `r/s`, `w/s` | Aantal lees- en schrijfoperaties per seconde (IOPS) | Vergelijk met wat de SSD/NVMe of SAN aankan |
| `rkB/s`, `wkB/s` | Doorvoer in kilobytes per seconde | Hoge doorvoer met lage IOPS wijst op sequentiële I/O (bijv. back-ups) |
| `r_await`, `w_await` | Gemiddelde wachttijd + servicetijd in milliseconden | NVMe: idealiter `< 1 ms`; SATA SSD: `< 5 ms`; > 20 ms wijst op duidelijke vertraging |
| `aqu-sz` | Gemiddelde wachtrijlengte (*average queue size*) | Hoge `aqu-sz` samen met stijgende `await` duidt op verzadiging |
| `%util` | Percentage van de tijd dat minstens één I/O-verzoek actief was | Op moderne NVMe/RAID-arrays kan `%util` 100% zijn terwijl er nog parallelle capaciteit is; kijk altijd naar `await` |

## Veroorzakende processen vinden met iotop

Zodra `iostat` aantoont dat een schijf verzadigd is, zoek je met `iotop` welk proces de I/O genereert:

```bash safe admin
sudo iotop -oPa
```

Verklaring van de vlaggen:

- `-o`: toon alleen processen die daadwerkelijk I/O uitvoeren (*only*).
- `-P`: toon processen in plaats van alle losse threads.
- `-a`: toon geaccumuleerde I/O sinds de start van `iotop` (handig bij korte I/O-pieken).

Voor niet-interactieve logging (bijvoorbeeld 5 metingen naar stdout of een logbestand):

```bash safe admin
sudo iotop -b -o -n 5 -d 2
```

Voorbeelduitvoer:

```output
Total DISK READ:       0.00 B/s | Total DISK WRITE:      46.82 M/s
Current DISK READ:     0.00 B/s | Current DISK WRITE:    49.10 M/s
    PID  PRIO  USER     DISK READ  DISK WRITE  SWAPIN      IO    COMMAND
   2184 be/4 postgres      0.00 B     44.10 M/s  0.00 % 82.45 % postgres: checkpointer
   1902 be/4 root          0.00 B      2.72 M/s  0.00 %  6.10 % [jbd2/nvme0n1p2-8]
```

Hier is direct duidelijk dat de PostgreSQL `checkpointer` een grote hoeveelheid data wegschrijft en de journal-thread (`jbd2`) daarbij meeloopt.

## Proces-I/O controleren zonder iotop (via /proc)

Als `iotop` niet geïnstalleerd is op een productiehost, kun je voor een verdacht proces (bijv. PID `2184`) direct `/proc/<PID>/io` uitlezen:

```bash safe admin
sudo cat /proc/2184/io
```

Let vooral op `read_bytes` en `write_bytes` (daadwerkelijke opslag-I/O, los van de page cache).

## Veelgemaakte fouten

- **Alleen naar `%util` kijken op NVMe of SAN-storage:** Parallelle storage-controllers verwerken tientallen verzoeken tegelijk. `%util = 95%` met `await = 0.5 ms` is geen probleem; `%util = 95%` met `await = 45 ms` wel.
- **Swap-activiteit aanzien voor applicatie-I/O:** Kijk in `iotop` naar de kolom `SWAPIN`. Als processen zwaar swappen, is geheugentekort de werkelijke oorzaak en niet een trage schijf.
- **Vergeten dat kernel-threads (`kworker`, `jbd2`) schrijfwerk van applicaties uitvoeren:** Wanneer een applicatie asynchroon naar de page cache schrijft, verschijnt de fysieke schrijf-I/O soms bij `flush`/`kworker` in plaats van het applicatieproces.
---
id: lnx12-vmstat-sar-sysstat-historie-analyse
title: Historische CPU-, geheugen- en I/O-belasting terugkijken met sar en vmstat
category: linux
subcategory: Kernel & Performance
description: Analyseer realtime systeemdruk met vmstat en onderzoek eerdere incidenten per tijdslot met sar uit het sysstat-pakket.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, sar, vmstat, sysstat]
tags: [sar, vmstat, sysstat, historie, monitoring, performance, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [lnx12-iostat-iotop-disk-latency-diagnose, lnx12-perf-cpu-bottleneck-flamegraph, lnx12-sysctl-vm-swappiness-dirty-ratio]
status: unverified
errorcodes: []
---

## Situatie

Een gebruiker meldt dat de applicatie gistermiddag om 14:15 uur onbereikbaar was, maar nu draait alles weer normaal. Met live tools zoals `top` zie je niets meer van het incident. Met **`vmstat`** krijg je direct een compact totaaloverzicht van CPU, geheugen, swap en I/O, terwijl **`sar`** (System Activity Reporter uit `sysstat`) periodiek metingen opslaat zodat je incidenten achteraf kunt reconstrueren.

## Sysstat installeren en dataverzameling activeren

```bash change admin
# Debian / Ubuntu
sudo apt update && sudo apt install -y sysstat

# RHEL / Rocky / AlmaLinux
sudo dnf install -y sysstat
```

Op Debian/Ubuntu staat het automatisch verzamelen standaard soms uit. Controleer `/etc/default/sysstat` en schakel de systemd-timer in:

```bash change admin
sudo sed -i 's/^ENABLED="false"/ENABLED="true"/' /etc/default/sysstat
sudo systemctl enable --now sysstat sysstat-collect.timer
```

Controleer of de timer actief is en of er al logbestanden worden aangemaakt in `/var/log/sysstat/` (Debian/Ubuntu) of `/var/log/sa/` (RHEL-familie):

```bash safe
systemctl status sysstat-collect.timer --no-pager
ls -lh /var/log/sysstat/ /var/log/sa/ 2>/dev/null
```

## Live totaalbeeld met vmstat

Voer `vmstat` uit met een interval van 1 seconde (bijvoorbeeld 5 metingen) en gebruik `-w` voor nette kolomuitlijning:

```bash safe
vmstat -w 1 5
```

Voorbeelduitvoer:

```output
--procs-- -----------------------memory---------------------- ---swap-- -----io---- -system-- --------cpu--------
   r    b         swpd         free         buff        cache   si   so    bi    bo   in   cs  us  sy  id  wa  st
   2    0            0      1420312       214800      8412904    0    0    12    48  410  892  14   3  82   1   0
   6    1            0      1418900       214804      8413120    0    0     0   840 1290 2840  68   9  11  12   0
```

### Waar let je op in vmstat?

- `r` (*runnable*): aantal processen dat CPU wil. Blijft `r` structureel hoger dan het aantal CPU-cores (`nproc`), dan is er CPU-verzadiging.
- `b` (*blocked*): processen die ononderbreekbaar wachten op I/O.
- `si` / `so`: swap-in en swap-out per seconde. Structurele activiteit (> 0) wijst op geheugendruk.
- `wa`: percentage CPU-tijd wachtend op I/O.
- `st` (*steal time*): op VM's wijst een hoge `st` erop dat de hypervisor overboekt is.

## Historische metingen opvragen met sar

Standaard leest `sar` het bestand van vandaag. Met `-s` (*start*) en `-e` (*end*) filter je op een tijdvenster, en met `-f` kies je een bestand van een eerdere dag (bijvoorbeeld dag `14` van de maand).

### CPU-belasting per tijdslot

```bash safe
sar -u -s 13:30:00 -e 15:00:00
```

Voor een eerdere dag (bijvoorbeeld op Debian/Ubuntu):

```bash safe
sar -u -f /var/log/sysstat/sa14 -s 13:30:00 -e 15:00:00
```

### Geheugen- en swapgebruik terugkijken

```bash safe
sar -r -s 13:30:00 -e 15:00:00
sar -S -s 13:30:00 -e 15:00:00
```

### Load average en run-queue-lengte

```bash safe
sar -q -s 13:30:00 -e 15:00:00
```

### Schijf- en netwerkactiviteit

```bash safe
sar -d -p -s 13:30:00 -e 15:00:00
sar -n DEV -s 13:30:00 -e 15:00:00
```

> [!TIP] De vlag `-p` bij `sar -d` toont leesbare apparaatnamen (zoals `nvme0n1` of `sda`) in plaats van ruwe major/minor-nummers (`dev259-0`).

## Overzicht van veelgebruikte sar-vlaggen

| Commando | Wat toont het? |
|---|---|
| `sar -u` | CPU-gebruik (`%user`, `%system`, `%iowait`, `%steal`, `%idle`) |
| `sar -r` | RAM-gebruik (`kbmemfree`, `kbmemused`, `%memused`, `kbcached`) |
| `sar -S` | Swapgebruik (`kbswpused`, `%swpused`) |
| `sar -q` | Run-queue (`runq-sz`), aantal taken (`plist-sz`) en load averages |
| `sar -b` | Algemene I/O-overdrachten (`tps`, `rtps`, `wtps`) |
| `sar -d -p` | Per-schijf statistieken inclusief `await` en `%util` |
| `sar -n DEV` | Netwerkverkeer per interface (`rxkB/s`, `txkB/s`, pakketten) |

## Veelgemaakte fouten

- **Eerste regel van `vmstat` interpreteren als actueel:** Net als bij `iostat` is de eerste regel van `vmstat` een gemiddelde sinds boot. Kijk altijd naar regel 2 en verder.
- **`sar` geeft `Cannot open /var/log/sysstat/saXX: No such file or directory`:** De collector was niet ingeschakeld of het systeem draait pas net (standaard interval is 10 minuten).
- **Verkeerde interpretatie van `%memused`:** Linux telt buffers en page cache soms mee in oudere versies; controleer altijd `kbavail` of `kbbuffers`/`kbcached` om het echte beschikbare geheugen te beoordelen.
---
id: lnx12-oom-killer-oom-score-adj-voorkomen
title: Linux OOM Killer-incidenten analyseren en kritieke services beschermen met oom_score_adj
category: linux
subcategory: Kernel & Performance
description: Spoor OOM Killer-gebeurtenissen op in kernel-logs en bescherm kritieke daemons tegen beëindiging met oom_score_adj en systemd OOMScoreAdjust.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, OOM Killer, systemd, geheugen]
tags: [oom, oom-killer, oom_score_adj, geheugen, systemd, troubleshooting]
wp: [B1-K2-W2, P2-K2-W2]
related: [lnx12-sysctl-vm-swappiness-dirty-ratio, lnx12-cgroups-v2-resource-isolatie-check, lnx12-vmstat-sar-sysstat-historie-analyse]
status: unverified
errorcodes: []
---

## Situatie

Een belangrijke service (zoals PostgreSQL, MySQL of een applicatieserver) verdwijnt plotseling met exit-signaal `SIGKILL` (status 137), zonder foutmelding in het eigen applicatielogboek. Wanneer het fysieke RAM en swap volledig uitgeput zijn, grijpt de **Linux Out-Of-Memory (OOM) Killer** in en beëindigt het proces met de hoogste `oom_score` om het besturingssysteem draaiend te houden.

## OOM Killer-incidenten terugvinden in de logs

Controleer de kernel-ringbuffer en het systemd-journaal op OOM-meldingen:

```bash safe admin
sudo dmesg -T | grep -iE 'out of memory|killed process|oom-killer'
sudo journalctl -k --grep='Out of memory|Killed process' --since "7 days ago"
```

Voorbeelduitvoer:

```output
[Tue May 12 03:14:22 2026] python3 invoked oom-killer: gfp_mask=0x140cca(GFP_HIGHUSER_MOVABLE|__GFP_COMP), order=0, oom_score_adj=0
[Tue May 12 03:14:22 2026] Out of memory: Killed process 4812 (java) total-vm:8412900kB, anon-rss:6124800kB, file-rss:0kB, shmem-rss:0kB, UID:1001 pgtables:12480kB oom_score_adj:0
```

Let op het verschil in de logregels:

- **`python3 invoked oom-killer`**: het proces dat toevallig de laatste geheugenaanvraag deed waardoor de grens werd bereikt. Dat hoeft niet de grootste verbruiker te zijn.
- **`Killed process 4812 (java)`**: het proces dat de kernel daadwerkelijk heeft gekozen en gedood op basis van `oom_score` en `anon-rss`.

> [!INFO] Controleer in `journalctl -k` ook de regels vlak vóór `Out of memory: Killed process`. De kernel logt daar een tabel met geheugengebruik van processen of de cgroup-limiet (bij `Memory cgroup out of memory`) die werd overschreden.

## Huidige oom_score van draaiende processen inspecteren

Elk proces heeft in `/proc/<PID>/` twee relevante bestanden:

- `oom_score`: de berekende score (0 tot 1000+); hoger betekent grotere kans om gedood te worden.
- `oom_score_adj`: instelbare aanpassing tussen `-1000` (volledig uitgesloten van OOM Killer) en `+1000` (als eerste doelwit).

Toon de top 10 processen met de hoogste OOM-score:

```bash safe
for pid in /proc/[0-9]*; do
  p=${pid#/proc/}
  if [ -r "$pid/oom_score" ] && [ -r "$pid/comm" ]; then
    printf "%-8s %-6s %-6s %s\n" "$p" "$(cat "$pid/oom_score")" "$(cat "$pid/oom_score_adj")" "$(cat "$pid/comm")"
  fi
done 2>/dev/null | sort -k2 -nr | head -n 10
```

Voorbeelduitvoer:

```output
4812     742    0      java
2190     210    -500   postgres
912      0      -1000  sshd
```

## Kritieke services beschermen via systemd

Pas `oom_score_adj` voor blijvende bescherming niet handmatig in `/proc` aan, maar via een systemd drop-in override met `OOMScoreAdjust=`.

Open een override voor bijvoorbeeld `postgresql.service`:

```bash change admin
sudo systemctl edit postgresql.service
```

Voeg het volgende blok toe:

```ini change admin
[Service]
OOMScoreAdjust=-800
```

Herlaad en herstart de service (of pas live aan voor het al draaiende proces):

```bash change admin
sudo systemctl daemon-reload
sudo systemctl restart postgresql.service
```

Controleer daarna of de waarde correct is overgenomen:

```bash safe
MAINPID=$(systemctl show -p MainPID --value postgresql.service)
cat /proc/"$MAINPID"/oom_score_adj
```

> [!WAARSCHUWING] Gebruik `-1000` spaarzaam (bijvoorbeeld voor `sshd` zodat je altijd kunt inloggen). Als je een applicatie met een geheugenlek op `-1000` zet, kan de OOM Killer die applicatie niet meer stoppen en zal de kernel uiteindelijk andere essentiële systeemprocessen doden of vastlopen. Voor databases is een waarde zoals `-500` tot `-800` veiliger.

## Preventieve maatregelen tegen OOM-incidenten

1. **Beperk geheugen per service met cgroups v2:** Gebruik `MemoryHigh=` en `MemoryMax=` in de systemd-unit van minder kritieke of geheugenintensieve services zodat een lek binnen die unit blijft.
2. **Stel `OOMScoreAdjust=+300` in voor batch- of worker-processen** die veilig mogen herstarten, zodat de OOM Killer altijd eerst hen kiest.
3. **Zorg voor gepaste swap en applicatielimieten:** Stel heap-limieten expliciet in (zoals `-Xmx` voor Java of `shared_buffers`/`work_mem` voor PostgreSQL) zodat applicaties samen binnen het beschikbare RAM blijven.

## Veelgemaakte fouten

- **Alleen naar de applicatielogs kijken:** Omdat `SIGKILL` niet door een proces kan worden afgevangen, schrijft de applicatie geen shutdown- of foutmelding weg. Controleer bij onverklaarbare crashes altijd eerst `dmesg` / `journalctl -k`.
- **Vergeten dat child-processen `oom_score_adj` erven:** Een master-proces zoals `sshd` of `postgres` geeft zijn `oom_score_adj` door aan child-processen, tenzij de applicatie (zoals PostgreSQL via `PG_OOM_ADJUST_FILE`) dit zelf terugzet voor worker-backends.
---
id: lnx12-hugepages-transparent-hugepages-tuning
title: HugePages en Transparent HugePages (THP) configureren voor databases
category: linux
subcategory: Kernel & Performance
description: Begrijp het verschil tussen statische HugePages en Transparent HugePages (THP) en configureer ze correct voor databases zoals PostgreSQL, Redis en Oracle.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, HugePages, THP, kernel, databases]
tags: [hugepages, thp, transparent-hugepages, geheugen, databases, tuning, sysctl]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-sysctl-vm-swappiness-dirty-ratio, lnx12-oom-killer-oom-score-adj-voorkomen, lnx12-cgroups-v2-resource-isolatie-check]
status: unverified
errorcodes: []
---

## Situatie

Standaard beheert Linux geheugen in pagina's van **4 KiB**. Op databaseservers met tientallen gigabytes aan gedeeld geheugen levert dat miljoenen paginatabel-ingangen op, wat leidt tot veel *TLB misses* (Translation Lookaside Buffer) en extra geheugenverbruik door paginatabellen.

Linux kent twee mechanismen voor grotere pagina's (meestal **2 MiB** op x86_64):

- **Statische HugePages (`vm.nr_hugepages`):** Vooraf gereserveerd geheugen dat niet naar swap gaat en expliciet door databases (zoals PostgreSQL of Oracle) wordt gebruikt.
- **Transparent HugePages (THP):** De kernel probeert automatisch op de achtergrond 4 KiB-pagina's samen te voegen tot 2 MiB-pagina's. Bij databases zoals Redis, MongoDB en vaak ook PostgreSQL kan THP juist onvoorspelbare latency-pieken (*compaction stalls*) en hoger geheugenverbruik bij `fork()` veroorzaken.

## Huidige status van HugePages en THP controleren

```bash safe
grep -i huge /proc/meminfo
cat /sys/kernel/mm/transparent_hugepage/enabled
cat /sys/kernel/mm/transparent_hugepage/defrag
```

Voorbeelduitvoer:

```output
AnonHugePages:    419840 kB
ShmemHugePages:        0 kB
HugePages_Total:       0
HugePages_Free:        0
HugePages_Rsvd:        0
HugePages_Surp:        0
Hugepagesize:       2048 kB
Hugetlb:               0 kB
[always] madvise never
always defer defer+madvise [madvise] never
```

De waarde tussen vierkante haken (`[always]`) is de huidige actieve instelling.

## Transparent HugePages (THP) uitschakelen of op madvise zetten

Voor veel databases (zoals Redis of MongoDB) wordt aangeraden THP op `never` te zetten, of op `madvise` zodat alleen applicaties die er expliciet om vragen THP gebruiken.

### Tijdelijk aanpassen (direct actief, niet persistent)

```bash change admin
echo never | sudo tee /sys/kernel/mm/transparent_hugepage/enabled
echo never | sudo tee /sys/kernel/mm/transparent_hugepage/defrag
```

### Permanent instellen via GRUB-kernelparameter

Voeg `transparent_hugepage=never` toe aan `GRUB_CMDLINE_LINUX` in `/etc/default/grub` en regenereer de GRUB-configuratie:

```bash change admin
# Controleer eerst de huidige regel
grep '^GRUB_CMDLINE_LINUX' /etc/default/grub
```

Na het bewerken van `/etc/default/grub` (bijvoorbeeld `GRUB_CMDLINE_LINUX="transparent_hugepage=never"`):

```bash change admin
# Debian / Ubuntu
sudo update-grub

# RHEL / Rocky / AlmaLinux (UEFI of BIOS)
sudo grub2-mkconfig -o /boot/grub2/grub.cfg
```

> [!TIP] Wil je niet herstarten of gebruik je `systemd-tmpfiles`? Je kunt THP ook bij elke boot via `/etc/tmpfiles.d/thp.conf` instellen met:
> `w /sys/kernel/mm/transparent_hugepage/enabled - - - - never`

## Statische HugePages reserveren voor een database

Stel dat je PostgreSQL gebruikt met `shared_buffers = 8GB` en een `Hugepagesize` van `2048 kB` (2 MiB). Dan heb je minimaal `8192 / 2 = 4096` pagina's nodig, plus een kleine marge voor extra gedeeld geheugen (bijvoorbeeld `4200` pagina's).

Stel dit in via `/etc/sysctl.d/99-hugepages.conf`:

```ini change admin
# 4200 * 2 MiB = 8400 MiB gereserveerd voor statische HugePages
vm.nr_hugepages = 4200
```

Pas de instelling toe en controleer direct of alle gevraagde pagina's daadwerkelijk konden worden gealloceerd:

```bash change admin
sudo sysctl -p /etc/sysctl.d/99-hugepages.conf
grep -E 'HugePages_(Total|Free|Rsvd)' /proc/meminfo
```

Voorbeelduitvoer:

```output
HugePages_Total:    4200
HugePages_Free:     4200
HugePages_Rsvd:        0
```

> [!WAARSCHUWING] Geheugen dat is gereserveerd via `vm.nr_hugepages` is niet meer beschikbaar voor reguliere processen of de page cache. Reserveer nooit te veel HugePages, anders raakt het reguliere RAM op en grijpt de OOM Killer in.

## Verificatie na starten van de database

Nadat je bijvoorbeeld PostgreSQL (met `huge_pages = on` of `try` in `postgresql.conf`) hebt herstart, controleer je of `HugePages_Free` is gedaald en overeenkomt met het verwachte verbruik:

```bash safe
grep -E 'HugePages_(Total|Free|Rsvd)' /proc/meminfo
```

## Veelgemaakte fouten

- **`HugePages_Total` is lager dan ingesteld in `vm.nr_hugepages`:** Het RAM was tijdens runtime te gefragmenteerd om aaneengesloten 2 MiB-blokken vrij te maken. Stel `vm.nr_hugepages` in via `/etc/sysctl.d/` (of kernelparameters `hugepages=4200`) zodat de allocatie direct tijdens het opstarten gebeurt.
- **Database start niet met `huge_pages = on`:** Er zijn te weinig HugePages gereserveerd voor het totale shared memory-segment. Verhoog `vm.nr_hugepages` met een marge boven `shared_buffers`, of controleer met `postgres -C shared_memory_size_in_huge_pages` (vanaf PostgreSQL 15) het exacte benodigde aantal.
- **Verwarring tussen `AnonHugePages` en `HugePages_Total`:** `AnonHugePages` in `/proc/meminfo` hoort bij Transparent HugePages (THP), niet bij statische HugePages.
---
id: lnx12-cgroups-v2-resource-isolatie-check
title: Cgroups v2 hiërarchie en actuele CPU-/geheugenlimieten inspecteren
category: linux
subcategory: Kernel & Performance
description: Controleer of Linux op cgroups v2 draait en inspecteer live CPU-, geheugen- en I/O-limieten en throttling van systemd-services en containers.
kind: reference
platform: Linux (kernel 5.x+)
difficulty: gemiddeld
tech: [Linux, cgroups v2, systemd, resource isolatie]
tags: [cgroups, cgroups-v2, systemd, cpu, geheugen, containers, troubleshooting]
wp: [B1-K1-W2, B1-K2-W2, P2-K2-W2]
related: [lnx12-oom-killer-oom-score-adj-voorkomen, lnx12-perf-cpu-bottleneck-flamegraph, lnx12-vmstat-sar-sysstat-historie-analyse]
status: unverified
errorcodes: []
---

## Situatie

Op moderne Linux-distributies (zoals Ubuntu 22.04+, Debian 11+, RHEL 9+) beheert de kernel resource-limieten voor systemd-services en containers via **cgroups v2** (de *unified hierarchy*). Wanneer een applicatie traag is terwijl de host nog vrije CPU heeft, of plotseling wordt gedood terwijl de host nog vrij RAM heeft, is de oorzaak vaak een cgroup-limiet op die specifieke service of container.

## Controleren of het systeem op cgroups v2 draait

Controleer het bestandssysteemtype van `/sys/fs/cgroup`:

```bash safe
stat -fc %T /sys/fs/cgroup
```

Voorbeelduitvoer:

```output
cgroup2fs
```

- `cgroup2fs`: het systeem draait volledig op **cgroups v2** (unified hierarchy).
- `tmpfs`: het systeem gebruikt nog cgroups v1 of een hybride modus.

Bekijk welke controllers (zoals `cpu`, `memory`, `io`, `pids`) op het hoogste niveau actief zijn:

```bash safe
cat /sys/fs/cgroup/cgroup.controllers
```

Voorbeelduitvoer:

```output
cpuset cpu io memory hugetlb pids rdma misc
```

## Hiërarchie en live verbruik bekijken met systemd-tools

Systemd biedt twee directe hulpmiddelen om de cgroup-boom en het actuele verbruik te inspecteren:

```bash safe
systemd-cgls --no-pager | head -n 30
```

Voor live CPU-, geheugen- en I/O-statistieken per slice en service (vergelijkbaar met `top`, maar per cgroup):

```bash safe
systemd-cgtop -n 1 --batch
```

Voorbeelduitvoer:

```output
Control Group                             Tasks   %CPU   Memory  Input/s Output/s
/                                           312   24.5     6.4G        -        -
/system.slice                               148   18.2     4.8G        -        -
/system.slice/postgresql.service             18   12.4     3.2G        -        -
/system.slice/nginx.service                   5    1.1    64.2M        -        -
```

## Actuele limieten en throttling van een proces of service controleren

Zoek eerst op in welke cgroup een specifiek proces (bijv. PID `2190`) draait:

```bash safe
cat /proc/2190/cgroup
```

Voorbeelduitvoer:

```output
0::/system.slice/postgresql.service
```

Inspecteer vervolgens de cgroup-bestanden in `/sys/fs/cgroup/system.slice/postgresql.service/`:

```bash safe
CG=/sys/fs/cgroup/system.slice/postgresql.service
cat "$CG/memory.current"
cat "$CG/memory.high"
cat "$CG/memory.max"
cat "$CG/memory.events"
cat "$CG/cpu.max"
cat "$CG/cpu.stat"
```

### Belangrijke cgroups v2-bestanden om te herkennen

| Bestand | Betekenis | Waar let je op? |
|---|---|---|
| `memory.current` | Huidig geheugengebruik in bytes | Vergelijk met `memory.high` en `memory.max` |
| `memory.high` | Zachte limiet (`max` = onbeperkt) | Bij overschrijding wordt het proces afgeremd (*throttled*) en geheugen teruggewonnen |
| `memory.max` | Harde limiet (`max` = onbeperkt) | Bij overschrijding grijpt de cgroup OOM Killer in |
| `memory.events` | Tellers voor `high`, `max`, `oom`, `oom_kill` | Een niet-nul `oom_kill` bewijst dat de cgroup-limiet processen heeft gedood |
| `cpu.max` | Quota en periode in microseconden (bijv. `50000 100000` = 50% van 1 core) | `max 100000` betekent geen CPU-limiet |
| `cpu.stat` | CPU-tijd en throttling (`nr_throttled`, `throttled_usec`) | Snel oplopende `nr_throttled` verklaart trage responstijden bij lage host-CPU |
| `pids.current` / `pids.max` | Aantal processen/threads en de limiet | Voorkomt fork-bombs; een te lage `pids.max` geeft `Resource temporarily unavailable` |

## Limieten van een systemd-service bekijken en aanpassen

Met `systemctl show` vraag je alle ingestelde resource-limieten op:

```bash safe
systemctl show postgresql.service -p MemoryCurrent -p MemoryHigh -p MemoryMax -p CPUQuotaPerSecUSec -p TasksMax
```

Wil je bijvoorbeeld een harde geheugenlimiet van 4 GiB en een CPU-limiet van 200% (2 cores) instellen op een niet-kritieke service (`worker.service`), gebruik dan `systemctl set-property`:

```bash change admin
sudo systemctl set-property worker.service MemoryHigh=3G MemoryMax=4G CPUQuota=200%
```

> [!INFO] `systemctl set-property` past de limiet zowel direct runtime aan als persistent (via drop-in bestanden in `/etc/systemd/system.control/`). Gebruik `--runtime` als de wijziging alleen tot de volgende herstart mag gelden.

## Veelgemaakte fouten

- **Alleen host-geheugen met `free -h` controleren bij OOM-crashes:** Een container of systemd-service met `MemoryMax=1G` kan door de OOM Killer worden beëindigd terwijl de host nog 30 GB vrij RAM heeft. Controleer altijd `memory.events` in de cgroup.
- **Onopgemerkte CPU-throttling in containers:** Bij een strakke `cpu.max`-limiet kan een applicatie hoge latency vertonen terwijl de host-CPU op 20% staat. Controleer `nr_throttled` en `throttled_usec` in `cpu.stat`.
- **`memory.current` blijft leeg of `cpu.stat` mist controllers:** Controleer of de betreffende accounting-opties in systemd zijn ingeschakeld (`MemoryAccounting=yes`, `CPUAccounting=yes`, `IOAccounting=yes`).
