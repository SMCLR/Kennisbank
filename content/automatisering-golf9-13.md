---
id: auto-py-scapy-socket-poortscanner-intern
title: Interne poort- en service-beschikbaarheidscontrole bouwen met Python socket en asyncio
category: automatisering
subcategory: Netwerkautomatisering
description: Asynchrone TCP-poort- en bannercontroles uitvoeren binnen eigen interne subnetten met Python asyncio, socket en ipaddress.
kind: script
platform: Python 3
difficulty: gemiddeld
tech: [Python, asyncio, socket, Netwerkbeheer]
tags: [Python, asyncio, socket, poortcontrole, TCP, ipaddress, beschikbaarheid, netwerkautomatisering, firewall, monitoring]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-ping-sweep-eigen-subnet-ipaddress, python-threadpoolexecutor-parallelle-checks-beheer, auto-py-cryptography-x509-cert-audit]
status: practice
errorcodes: []
source: Python Documentation - asyncio Streams | https://docs.python.org/3/library/asyncio-stream.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na firewallwijzigingen, servermigraties of patching wil je snel verifiëren of interne diensten (zoals SSH op 22, HTTPS op 443, LDAPS op 636 of RDP op 3389) bereikbaar zijn op een reeks eigen servers. Met Python `asyncio` en `socket` bouw je zonder externe afhankelijkheden een snelle, begrensde beschikbaarheidscontrole die honderden host-poortcombinaties binnen enkele seconden controleert en het resultaat gestructureerd als JSON uitvoert. Gebruik dergelijke controles uitsluitend op systemen en netwerken waarvoor je expliciet beheermandaat hebt.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `asyncio.open_connection()` | Opent asynchroon een TCP-verbinding | Non-blocking verbinden met host en poort |
| `asyncio.wait_for()` | Begrenst de wachttijd per verbinding | Voorkomt vastlopen op gefilterde poorten (`DROP`) |
| `asyncio.Semaphore(n)` | Limiteert gelijktijdige verbindingen | Beschermt file descriptors en firewall-statetabellen |
| `ipaddress.ip_network()` | Expandeert CIDR-notatie naar host-IP's | Veilig valideren en itereren over eigen subnetten |
| `writer.close()` + `wait_closed()` | Sluit TCP-sockets netjes af | Voorkomt `TIME_WAIT`-ophoping en socket-leks |
| `socket.getservbyport()` | Vertaalt poortnummer naar standaard servicenaam | Leesbare rapportage van bekende TCP-poorten |

## Stappenplan en voorbeeldscript

Het script valideert eerst dat het opgegeven subnet een privaat RFC1918-bereik is, beperkt het aantal gelijktijdige verbindingen met een `Semaphore` en meet per open poort de verbindingstijd in milliseconden. Sla dit op als `check_internal_ports.py`.

```python safe
#!/usr/bin/env python3
import argparse
import asyncio
import ipaddress
import json
import socket
import time


async def check_port(host: str, port: int, timeout: float, sem: asyncio.Semaphore) -> dict:
    async with sem:
        start = time.perf_counter()
        try:
            reader, writer = await asyncio.wait_for(
                asyncio.open_connection(host, port),
                timeout=timeout,
            )
            latency_ms = round((time.perf_counter() - start) * 1000, 1)
            writer.close()
            await writer.wait_closed()
            try:
                service = socket.getservbyport(port, "tcp")
            except OSError:
                service = "unknown"
            return {
                "host": host,
                "port": port,
                "service": service,
                "status": "open",
                "latency_ms": latency_ms,
            }
        except (asyncio.TimeoutError, ConnectionRefusedError, OSError):
            return {
                "host": host,
                "port": port,
                "status": "closed_or_filtered",
            }


async def run_check(hosts: list[str], ports: list[int], timeout: float, concurrency: int) -> list[dict]:
    sem = asyncio.Semaphore(concurrency)
    tasks = [check_port(h, p, timeout, sem) for h in hosts for p in ports]
    results = await asyncio.gather(*tasks)
    return [r for r in results if r["status"] == "open"]


def main() -> None:
    parser = argparse.ArgumentParser(description="Interne TCP-beschikbaarheidscontrole")
    parser.add_argument("--cidr", required=True, help="Intern subnet, bijv. 10.20.30.0/28")
    parser.add_argument("--ports", default="22,80,443,636,3389", help="Kommagescheiden TCP-poorten")
    parser.add_argument("--timeout", type=float, default=1.0, help="Timeout per poort in seconden")
    parser.add_argument("--concurrency", type=int, default=100, help="Max gelijktijdige sockets")
    args = parser.parse_args()

    network = ipaddress.ip_network(args.cidr, strict=False)
    if not network.is_private:
        raise SystemExit("Afgebroken: controle is alleen toegestaan op private interne netwerken.")

    hosts = [str(ip) for ip in network.hosts()]
    ports = [int(p.strip()) for p in args.ports.split(",") if p.strip()]
    open_ports = asyncio.run(run_check(hosts, ports, args.timeout, args.concurrency))
    print(json.dumps(open_ports, indent=2))


if __name__ == "__main__":
    main()
```

Voer het script uit op een beheersubnet:

```bash safe
python3 check_internal_ports.py --cidr 10.20.30.0/28 --ports 22,443,636 --timeout 1.0 --concurrency 50
```

## Voorbeeld

```text output
[
  {
    "host": "10.20.30.1",
    "port": 22,
    "service": "ssh",
    "status": "open",
    "latency_ms": 2.4
  },
  {
    "host": "10.20.30.1",
    "port": 443,
    "service": "https",
    "status": "open",
    "latency_ms": 3.1
  },
  {
    "host": "10.20.30.10",
    "port": 636,
    "service": "ldaps",
    "status": "open",
    "latency_ms": 1.8
  }
]
```

## Veelvoorkomende fouten

- **`OSError: [Errno 24] Too many open files`**: Treedt op wanneer je zonder `asyncio.Semaphore` duizenden taken tegelijk start en de OS-limiet (`ulimit -n`) overschrijdt. Houd `--concurrency` tussen 50 en 200.
- **Te korte timeout op WAN- of VPN-links**: Bij een timeout van `0.2` seconden over een trage site-to-site VPN worden bereikbare poorten onterecht als `closed_or_filtered` gemarkeerd. Gebruik minimaal `1.0` tot `2.0` seconden.
- **IDS/IPS-meldingen door te hoge scanfrequentie**: Zelfs op interne netwerken kunnen firewalls een plotselinge piek van SYN-pakketten als poortscan blokkeren. Beperk de scope tot bekende beheerpoorten en stem grotere controles af met netwerkbeheer.
- **Onvolledige socket-afsluiting**: Het vergeten van `await writer.wait_closed()` veroorzaakt op Windows en Linux waarschuwingen over open transports bij het afsluiten van de event loop.

## Controle achteraf

Verifieer op één bekende host of de uitkomst overeenkomt met een handmatige controle via `nc` of PowerShell `Test-NetConnection`:

```bash safe
nc -zv -w 2 10.20.30.10 636
```

Controleer daarnaast of het script correct weigert te draaien op publieke IP-adressen door bijvoorbeeld `--cidr 203.0.113.0/29` te testen; het script moet direct stoppen met een foutmelding.

---
id: auto-py-dnspython-spf-dmarc-audit
title: SPF-, DKIM- en DMARC-records van een domeinportfolio automatisch auditen met dnspython
category: automatisering
subcategory: Python
description: E-mailbeveiligingsrecords (SPF, DKIM en DMARC) van meerdere domeinen geautomatiseerd opvragen en toetsen op beleid en DNS-lookups met dnspython.
kind: script
platform: Python 3
difficulty: gemiddeld
tech: [Python, dnspython, DNS, E-mailbeveiliging]
tags: [Python, dnspython, SPF, DKIM, DMARC, DNS, audit, e-mailbeveiliging, TXT-record, compliance]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-dns-checker-records-vergelijken-met-verwachting, auto-py-jinja2-rapport-html-markdown, auto-py-cryptography-x509-cert-audit]
status: practice
errorcodes: []
source: dnspython Documentation | https://dnspython.readthedocs.io/en/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties beheren vaak tientallen hoofd-, neven- en parkeerdomeinen. Ontbrekende of foutieve SPF-, DKIM- of DMARC-records maken domeinen kwetsbaar voor spoofing en zorgen voor slechte e-mailaflevering. Met `dnspython` controleer je geautomatiseerd alle domeinen uit een lijst op aanwezigheid van `v=spf1`, het DMARC-beleid (`p=reject` of `p=quarantine`) en veelgebruikte DKIM-selectors, zodat afwijkingen direct zichtbaar worden in CI/CD of nachtelijke audits.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `dns.resolver.Resolver()` | Configureert een eigen DNS-resolver | Vaste nameservers en timeouts instellen |
| `resolver.resolve(name, "TXT")` | Vraagt TXT-records op | Ophalen van SPF, `_dmarc.<domein>` en DKIM |
| `rdata.strings` | Bevat de ruwe byte-segmenten van een TXT-record | Lange DKIM- en SPF-records zonder opsplitsfout samenvoegen |
| `dns.resolver.NXDOMAIN` | Fout wanneer domein of subdomein niet bestaat | Detecteren van ontbrekende `_dmarc`- of DKIM-records |
| `dns.resolver.NoAnswer` | Domein bestaat, maar gevraagd recordtype ontbreekt | Signaleren van domein zonder TXT-record |
| `resolver.lifetime` | Maximale totale wachttijd per query | Voorkomt dat één onbereikbare nameserver de audit vertraagt |

## Stappenplan en voorbeeldscript

Installeer eerst `dnspython` in een virtuele omgeving:

```bash change
python3 -m venv .venv
.venv/bin/pip install dnspython
```

Maak daarna `audit_mail_dns.py` aan. Het script voegt gesplitste TXT-strings samen, telt het aantal `include:`- en `redirect=`-mechanismen in SPF en beoordeelt het DMARC-beleid.

```python safe
#!/usr/bin/env python3
import argparse
import json
import re
import dns.resolver
import dns.exception


def query_txt(resolver: dns.resolver.Resolver, name: str) -> list[str]:
    try:
        answers = resolver.resolve(name, "TXT")
        records = []
        for rdata in answers:
            joined = b"".join(rdata.strings).decode("utf-8", errors="replace")
            records.append(joined)
        return records
    except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer, dns.exception.DNSException):
        return []


def audit_domain(resolver: dns.resolver.Resolver, domain: str, dkim_selectors: list[str]) -> dict:
    root_txt = query_txt(resolver, domain)
    spf_records = [r for r in root_txt if r.lower().startswith("v=spf1")]
    spf_status = "ok"
    spf_lookups = 0

    if len(spf_records) == 0:
        spf_status = "missing"
    elif len(spf_records) > 1:
        spf_status = "error_multiple_spf"
    else:
        mechanisms = re.findall(r"\b(include:|a\b|mx\b|ptr\b|exists:|redirect=)", spf_records[0], re.I)
        spf_lookups = len(mechanisms)
        if spf_lookups > 10:
            spf_status = "warning_lookup_limit"

    dmarc_txt = query_txt(resolver, f"_dmarc.{domain}")
    dmarc_records = [r for r in dmarc_txt if r.lower().startswith("v=dmarc1")]
    dmarc_policy = "missing"
    if dmarc_records:
        match = re.search(r"\bp=(none|quarantine|reject)\b", dmarc_records[0], re.I)
        dmarc_policy = match.group(1).lower() if match else "invalid"

    found_dkim = []
    for selector in dkim_selectors:
        dkim_txt = query_txt(resolver, f"{selector}._domainkey.{domain}")
        if any("v=dkim1" in r.lower() or "p=" in r.lower() for r in dkim_txt):
            found_dkim.append(selector)

    return {
        "domain": domain,
        "spf_status": spf_status,
        "spf_direct_lookups": spf_lookups,
        "dmarc_policy": dmarc_policy,
        "dkim_selectors_found": found_dkim,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Audit SPF, DKIM en DMARC per domein")
    parser.add_argument("--domains", required=True, help="Tekstbestand met één domein per regel")
    parser.add_argument("--selectors", default="selector1,selector2,google,default", help="DKIM-selectors")
    parser.add_argument("--nameserver", default="9.9.9.9", help="Te gebruiken DNS-resolver")
    args = parser.parse_args()

    resolver = dns.resolver.Resolver(configure=False)
    resolver.nameservers = [args.nameserver]
    resolver.timeout = 2.0
    resolver.lifetime = 4.0

    selectors = [s.strip() for s in args.selectors.split(",") if s.strip()]
    with open(args.domains, encoding="utf-8") as fh:
        domains = [line.strip() for line in fh if line.strip() and not line.startswith("#")]

    report = [audit_domain(resolver, d, selectors) for d in domains]
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
```

Voer de audit uit tegen een domeinlijst:

```bash safe
.venv/bin/python audit_mail_dns.py --domains domeinen.txt --selectors selector1,selector2,mail
```

## Voorbeeld

```text output
[
  {
    "domain": "voorbeeld.nl",
    "spf_status": "ok",
    "spf_direct_lookups": 3,
    "dmarc_policy": "reject",
    "dkim_selectors_found": [
      "selector1",
      "selector2"
    ]
  },
  {
    "domain": "parkeerdomein.nl",
    "spf_status": "missing",
    "spf_direct_lookups": 0,
    "dmarc_policy": "missing",
    "dkim_selectors_found": []
  }
]
```

## Veelvoorkomende fouten

- **Opgesplitste TXT-records foutief parsen**: DNS-TXT-records langer dan 255 tekens (zoals 2048-bits DKIM-sleutels) bestaan uit meerdere strings. Gebruik altijd `b"".join(rdata.strings)` in plaats van `str(rdata)` zodat er geen extra aanhalingstekens in de waarde blijven staan.
- **Meerdere SPF-records op één domein**: Twee losse `v=spf1`-TXT-records veroorzaken volgens RFC 7208 een `PermError`. Voeg mechanismen samen in één enkel SPF-record.
- **Alleen directe SPF-lookups tellen**: Geneste `include:`-records tellen ook mee voor de RFC-limiet van 10 DNS-lookups. Zie `spf_direct_lookups` als ondergrens en breid zo nodig recursief uit.
- **Lokale DNS-cache gebruiken tijdens wijzigingen**: Een interne resolver kan oude TTL's vasthouden. Stel met `resolver.nameservers` expliciet een neutrale of autoritatieve nameserver in.

## Controle achteraf

Vergelijk een opvallende uitkomst direct met `dig` of `Resolve-DnsName`:

```bash safe
dig +short TXT _dmarc.voorbeeld.nl @9.9.9.9
dig +short TXT selector1._domainkey.voorbeeld.nl @9.9.9.9
```

Controleer voor parkeerdomeinen die geen e-mail versturen of er minimaal `v=spf1 -all` en `v=DMARC1; p=reject;` actief zijn.

---
id: auto-py-cryptography-x509-cert-audit
title: X.509-certificaatketens, SAN-namen en sleutellengtes controleren met Python cryptography
category: automatisering
subcategory: Python
description: TLS-eindpuntcertificaten inspecteren op geldigheidsduur, Subject Alternative Names, sleutellengte en handtekeningalgoritme met Python cryptography en ssl.
kind: script
platform: Python 3
difficulty: gemiddeld
tech: [Python, cryptography, TLS, X.509]
tags: [Python, cryptography, X.509, TLS, certificaat, SAN, RSA, ECDSA, vervaldatum, security-audit]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-tls-certificaat-vervaldatum-checker-ssl-socket, auto-py-scapy-socket-poortscanner-intern, auto-py-jinja2-rapport-html-markdown]
status: practice
errorcodes: []
source: Python Cryptography Documentation - X.509 | https://cryptography.io/en/latest/x509/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard controle op alleen de vervaldatum van een TLS-certificaat mist belangrijke beveiligingsrisico's, zoals verouderde RSA-sleutels korter dan 2048 bits, SHA-1-handtekeningen of ontbrekende hostnamen in de Subject Alternative Name (SAN)-extensie. Met de Python-bibliotheek `cryptography` haal je het DER-certificaat op via `ssl` en inspecteer je alle X.509-eigenschappen gestructureerd, zodat zwakke of bijna verlopen certificaten ruim op tijd worden gesignaleerd.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `ssl.create_default_context()` | Maakt een geverifieerde TLS-context aan | Controleert keten en hostnaam tijdens de handshake |
| `ssock.getpeercert(binary_form=True)` | Haalt het ruwe DER-certificaat op | Direct inlezen in `cryptography.x509` |
| `x509.load_der_x509_certificate()` | Parset binaire DER-data naar een X.509-object | Veilig uitlezen van velden en extensies |
| `cert.not_valid_after_utc` | Vervaldatum in timezone-aware UTC | Betrouwbaar resterende dagen berekenen |
| `cert.public_key()` | Geeft het sleutelobject (RSA, EC, Ed25519) | Controleren van sleuteltype en sleutellengte (`key_size`) |
| `ExtensionOID.SUBJECT_ALTERNATIVE_NAME` | Leest alle DNS-namen in de SAN-extensie | Verifiëren of alle verwachte domeinen zijn opgenomen |

## Stappenplan en voorbeeldscript

Installeer `cryptography` in een virtuele omgeving:

```bash change
python3 -m venv .venv
.venv/bin/pip install cryptography
```

Schrijf `audit_x509.py` om een lijst met `host:poort`-eindpunten te controleren op geldigheid, vervaldatum, sleutelsterkte en SAN-lijst:

```python safe
#!/usr/bin/env python3
import argparse
import datetime
import json
import socket
import ssl
from cryptography import x509
from cryptography.hazmat.primitives.asymmetric import ec, rsa
from cryptography.x509.oid import ExtensionOID


def inspect_endpoint(host: str, port: int, warn_days: int, timeout: float = 5.0) -> dict:
    context = ssl.create_default_context()
    chain_verified = True
    verify_error = None

    try:
        with socket.create_connection((host, port), timeout=timeout) as sock:
            with context.wrap_socket(sock, server_hostname=host) as ssock:
                der_cert = ssock.getpeercert(binary_form=True)
                tls_version = ssock.version()
    except ssl.SSLCertVerificationError as exc:
        chain_verified = False
        verify_error = str(exc)
        unverified_ctx = ssl._create_unverified_context()
        with socket.create_connection((host, port), timeout=timeout) as sock:
            with unverified_ctx.wrap_socket(sock, server_hostname=host) as ssock:
                der_cert = ssock.getpeercert(binary_form=True)
                tls_version = ssock.version()

    cert = x509.load_der_x509_certificate(der_cert)
    now = datetime.datetime.now(datetime.timezone.utc)
    days_left = (cert.not_valid_after_utc - now).days

    pub_key = cert.public_key()
    if isinstance(pub_key, rsa.RSAPublicKey):
        key_type, key_bits = "RSA", pub_key.key_size
    elif isinstance(pub_key, ec.EllipticCurvePublicKey):
        key_type, key_bits = f"ECDSA/{pub_key.curve.name}", pub_key.key_size
    else:
        key_type, key_bits = type(pub_key).__name__, None

    try:
        san_ext = cert.extensions.get_extension_for_oid(ExtensionOID.SUBJECT_ALTERNATIVE_NAME)
        sans = san_ext.value.get_values_for_type(x509.DNSName)
    except x509.ExtensionNotFound:
        sans = []

    sig_hash = cert.signature_hash_algorithm.name if cert.signature_hash_algorithm else "none"
    findings = []
    if not chain_verified:
        findings.append(f"chain_invalid: {verify_error}")
    if days_left <= warn_days:
        findings.append(f"expires_soon: {days_left}d")
    if key_type == "RSA" and (key_bits or 0) < 2048:
        findings.append(f"weak_rsa_key: {key_bits}")
    if sig_hash.lower() in {"md5", "sha1"}:
        findings.append(f"weak_signature: {sig_hash}")

    return {
        "endpoint": f"{host}:{port}",
        "tls_version": tls_version,
        "chain_verified": chain_verified,
        "subject": cert.subject.rfc4514_string(),
        "issuer": cert.issuer.rfc4514_string(),
        "days_left": days_left,
        "key_type": key_type,
        "key_bits": key_bits,
        "signature_hash": sig_hash,
        "san_count": len(sans),
        "sans": sans[:10],
        "findings": findings,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="X.509 TLS-certificaataudit")
    parser.add_argument("endpoints", nargs="+", help="Eindpunten als host of host:poort")
    parser.add_argument("--warn-days", type=int, default=30, help="Waarschuwingsdrempel in dagen")
    args = parser.parse_args()

    results = []
    for ep in args.endpoints:
        host, _, port_str = ep.partition(":")
        port = int(port_str) if port_str else 443
        results.append(inspect_endpoint(host, port, args.warn_days))
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
```

Voer de audit uit op één of meer HTTPS- of LDAPS-eindpunten:

```bash safe
.venv/bin/python audit_x509.py portaal.voorbeeld.nl:443 ldaps.intern.local:636 --warn-days 30
```

## Voorbeeld

```text output
[
  {
    "endpoint": "portaal.voorbeeld.nl:443",
    "tls_version": "TLSv1.3",
    "chain_verified": true,
    "subject": "CN=portaal.voorbeeld.nl",
    "issuer": "CN=R11,O=Let's Encrypt,C=US",
    "days_left": 54,
    "key_type": "ECDSA/secp256r1",
    "key_bits": 256,
    "signature_hash": "sha256",
    "san_count": 2,
    "sans": [
      "portaal.voorbeeld.nl",
      "www.voorbeeld.nl"
    ],
    "findings": []
  }
]
```

## Veelvoorkomende fouten

- **Ontbrekende `server_hostname` (SNI)**: Zonder `server_hostname=host` in `wrap_socket()` stuurt een reverse proxy met meerdere vhosts het standaardcertificaat terug, waardoor je het verkeerde certificaat controleert.
- **Interne CA niet vertrouwd in Python-omgeving**: Bij interne PKI-certificaten geeft `create_default_context()` een ketenfout als de interne root-CA niet in de CA-bundle staat. Laad een eigen CA-bestand met `context.load_verify_locations(cafile="/etc/ssl/certs/internal-ca.pem")`.
- **Verouderde property `not_valid_after`**: In `cryptography >= 42` is `not_valid_after` (naive datetime) verouderd; gebruik altijd `not_valid_after_utc` om `DeprecationWarning` en tijdzonefouten te voorkomen.
- **Certificaat zonder SAN-extensie**: Oudere interne certificaten gebruiken soms alleen de Common Name (`CN`). Vang `x509.ExtensionNotFound` altijd expliciet af zodat het script niet crasht.

## Controle achteraf

Vergelijk de certificaatketen en SAN-velden met `openssl s_client` om te bevestigen dat tussenliggende certificaten correct worden meegestuurd:

```bash safe
openssl s_client -connect portaal.voorbeeld.nl:443 -servername portaal.voorbeeld.nl -showcerts </dev/null 2>/dev/null | openssl x509 -noout -dates -subject -issuer
```

---
id: auto-py-ldap3-active-directory-queries
title: Active Directory en OpenLDAP vanaf Linux/Windows bevragen met Python ldap3 over LDAPS
category: automatisering
subcategory: Python
description: Gebruikers, groepen en verlopen accounts platformonafhankelijk uitlezen uit Active Directory of OpenLDAP via LDAPS met Python ldap3 en paginatie.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, ldap3, Active Directory, LDAPS]
tags: [Python, ldap3, LDAPS, Active Directory, OpenLDAP, TLS, paginatie, gebruikersbeheer, directory-audit, Linux]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-systeembeheer, auto-py-cryptography-x509-cert-audit, auto-py-msal-microsoft-graph-python]
status: practice
errorcodes: []
source: ldap3 Documentation | https://ldap3.readthedocs.io/en/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vanuit Linux-beheerhosts, Docker-containers of CI-runners heb je geen toegang tot de Windows PowerShell-module `ActiveDirectory`. Met de pure-Python bibliotheek `ldap3` bevraag je Active Directory en OpenLDAP veilig over LDAPS (poort 636) met volledige TLS-certificaatverificatie, zonder C-compiler of `libldap`-pakketten te hoeven installeren. Zo automatiseer je gebruikersaudits, groepscontroles en rapportages volledig platformonafhankelijk.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `Tls(validate=ssl.CERT_REQUIRED)` | Dwingt geldige LDAPS-certificaatcontrole af | Voorkomt man-in-the-middle bij directory-binds |
| `Server(..., port=636, use_ssl=True)` | Definieert de LDAPS-verbinding | Versleutelde bind en zoekopdrachten naar domeincontroller |
| `Connection(..., auto_bind=True)` | Authenticeert met service-account | Lezen van objecten met minimale leesrechten |
| `conn.extend.standard.paged_search()` | Haalt resultaten in pagina's op | Omzeilt de standaard AD-limiet van 1000 objecten |
| `escape_filter_chars()` | Escapet speciale tekens in LDAP-filters | Voorkomt LDAP-injectie bij gebruikersinvoer |
| `SUBTREE` | Zoekbereik inclusief onderliggende OU's | Volledige structuur onder een `search_base` doorzoeken |

## Stappenplan en voorbeeldscript

Installeer `ldap3` in een virtuele omgeving:

```bash change
python3 -m venv .venv
.venv/bin/pip install ldap3
```

Zet de inloggegevens van een read-only service-account als omgevingsvariabelen en verwijs naar het interne CA-certificaat:

```bash change
export LDAP_HOST="dc01.intern.local"
export LDAP_USER="CN=svc-audit,OU=ServiceAccounts,DC=intern,DC=local"
export LDAP_PASSWORD="<SERVICE_ACCOUNT_PASSWORD>"
export LDAP_BASE_DN="OU=Medewerkers,DC=intern,DC=local"
export LDAP_CA_FILE="/etc/ssl/certs/internal-root-ca.pem"
```

Maak `audit_ad_users.py` om actieve gebruikers en hun groepslidmaatschappen gepagineerd op te halen:

```python safe
#!/usr/bin/env python3
import json
import os
import ssl
from ldap3 import ALL, Connection, SUBTREE, Server, Tls
from ldap3.utils.conv import escape_filter_chars


def fetch_active_users(department_filter: str | None = None) -> list[dict]:
    tls_config = Tls(
        validate=ssl.CERT_REQUIRED,
        ca_certs_file=os.environ["LDAP_CA_FILE"],
        version=ssl.PROTOCOL_TLS_CLIENT,
    )
    server = Server(
        os.environ["LDAP_HOST"],
        port=636,
        use_ssl=True,
        tls=tls_config,
        get_info=ALL,
        connect_timeout=5,
    )

    # Active Directory filter: persoon, niet uitgeschakeld (bit 2 van userAccountControl)
    base_filter = "(&(objectClass=user)(objectCategory=person)(!(userAccountControl:1.2.840.113556.1.4.803:=2)))"
    if department_filter:
        safe_dept = escape_filter_chars(department_filter)
        ldap_filter = f"(&{base_filter}(department={safe_dept}))"
    else:
        ldap_filter = base_filter

    users = []
    with Connection(
        server,
        user=os.environ["LDAP_USER"],
        password=os.environ["LDAP_PASSWORD"],
        auto_bind=True,
        read_only=True,
    ) as conn:
        entries = conn.extend.standard.paged_search(
            search_base=os.environ["LDAP_BASE_DN"],
            search_filter=ldap_filter,
            search_scope=SUBTREE,
            attributes=["sAMAccountName", "userPrincipalName", "department", "lastLogonTimestamp", "memberOf"],
            paged_size=500,
            generator=True,
        )
        for entry in entries:
            if entry.get("type") != "searchResEntry":
                continue
            attrs = entry["attributes"]
            users.append({
                "sam": attrs.get("sAMAccountName"),
                "upn": attrs.get("userPrincipalName"),
                "department": attrs.get("department"),
                "group_count": len(attrs.get("memberOf", [])),
            })
    return users


if __name__ == "__main__":
    result = fetch_active_users(department_filter=os.getenv("LDAP_DEPT"))
    print(json.dumps(result, indent=2))
```

Voer het script uit:

```bash safe
.venv/bin/python audit_ad_users.py
```

## Voorbeeld

```text output
[
  {
    "sam": "j.devries",
    "upn": "j.devries@intern.local",
    "department": "IT-Beheer",
    "group_count": 12
  },
  {
    "sam": "s.bakker",
    "upn": "s.bakker@intern.local",
    "department": "IT-Beheer",
    "group_count": 9
  }
]
```

## Veelvoorkomende fouten

- **Stilzwijgend afgekapt op 1000 objecten**: Bij een gewone `conn.search()` geeft Active Directory maximaal `MaxPageSize` (standaard 1000) resultaten terug. Gebruik altijd `conn.extend.standard.paged_search()`.
- **TLS-certificaatfout bij gebruik van IP-adres**: Wanneer je verbindt via het IP-adres van een domeincontroller in plaats van de FQDN faalt hostnaamverificatie. Gebruik altijd de FQDN die in het SAN-veld van het LDAPS-certificaat staat.
- **Referrals in forest-root**: Een zoekopdracht direct op `DC=intern,DC=local` geeft referral-entries terug zonder `attributes`-sleutel. Filter altijd op `entry.get("type") == "searchResEntry"` of richt de `search_base` op een specifieke OU.
- **Ongefilterde gebruikersinvoer in LDAP-filters**: Haakjes of sterretjes in variabelen kunnen de filterlogica omzeilen. Gebruik altijd `escape_filter_chars()` voor dynamische waarden.

## Controle achteraf

Controleer met `ldapsearch` of de TLS-handshake en bind met hetzelfde account en CA-bestand slagen:

```bash safe
LDAPTLS_CACERT="$LDAP_CA_FILE" ldapsearch -H "ldaps://$LDAP_HOST:636" -D "$LDAP_USER" -w "$LDAP_PASSWORD" -b "$LDAP_BASE_DN" "(objectClass=user)" sAMAccountName | head -n 20
```

Verifieer daarnaast in de AD-beveiligingslogboeken dat het service-account uitsluitend leesrechten heeft (`read_only=True` in het script én op AD-ACL-niveau).

---
id: auto-py-msal-microsoft-graph-python
title: Microsoft Graph API aanroepen vanuit Python met msal (Client Credentials) en paginatie
category: automatisering
subcategory: Cloud en provisioning
description: Geautomatiseerd Entra ID- en Microsoft 365-gegevens ophalen via Microsoft Graph met msal ConfidentialClientApplication, tokenvernieuwing en @odata.nextLink-paginatie.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, MSAL, Microsoft Graph, Entra ID]
tags: [Python, msal, Microsoft Graph, Entra ID, OAuth2, Client Credentials, paginatie, API, automatisering, Azure]
wp: [P2-K1-W2, P2-K2-W1]
related: [api-paginering-beheerintegraties, auto-py-ldap3-active-directory-queries, auto-py-jinja2-rapport-html-markdown]
status: practice
errorcodes: []
source: Microsoft Learn - MSAL for Python | https://learn.microsoft.com/en-us/entra/msal/python/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor achtergrondscripts, nachtelijke licentie-audits of synchronisatie tussen Microsoft Entra ID en interne CMDB's wil je Microsoft Graph aanroepen zonder interactieve gebruikerslogin. Met `msal` (`ConfidentialClientApplication`) haal je op een veilige manier een OAuth 2.0-toegangstoken op via de Client Credentials-flow, verwerk je paginatie via `@odata.nextLink` en handel je HTTP 429-throttling netjes af.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `ConfidentialClientApplication` | MSAL-client voor daemon-applicaties | Authenticeren met app-registratie en secret of certificaat |
| `acquire_token_for_client()` | Haalt geldig app-only bearer-token op | Gebruikt automatisch de lokale MSAL-tokencache |
| `scopes=["https://graph.microsoft.com/.default"]` | Vraagt alle toegekende app-permissies aan | Verplicht formaat bij Client Credentials-flow |
| `@odata.nextLink` | URL naar de volgende resultatenpagina | Volledige dataset ophalen bij meer dan 100 objecten |
| `$select` en `$top` | Beperkt kolommen en paginagrootte | Lagere latency en minder kans op throttling |
| `Retry-After`-header | Wachttijd bij HTTP 429 (Too Many Requests) | Nette backoff zonder API-blokkades |

## Stappenplan en voorbeeldscript

Installeer `msal` en `requests`:

```bash change
python3 -m venv .venv
.venv/bin/pip install msal requests
```

Configureer in Entra ID een App Registration met uitsluitend de benodigde **Application permissions** (bijvoorbeeld `User.Read.All`) inclusief Admin Consent. Zet de waarden in omgevingsvariabelen:

```bash change
export AZURE_TENANT_ID="<TENANT_GUID>"
export AZURE_CLIENT_ID="<CLIENT_GUID>"
export AZURE_CLIENT_SECRET="<CLIENT_SECRET>"
```

Sla het script op als `graph_list_users.py`:

```python safe
#!/usr/bin/env python3
import json
import os
import time
import msal
import requests

GRAPH_SCOPE = ["https://graph.microsoft.com/.default"]


def get_access_token() -> str:
    authority = f"https://login.microsoftonline.com/{os.environ['AZURE_TENANT_ID']}"
    app = msal.ConfidentialClientApplication(
        client_id=os.environ["AZURE_CLIENT_ID"],
        authority=authority,
        client_credential=os.environ["AZURE_CLIENT_SECRET"],
    )
    result = app.acquire_token_for_client(scopes=GRAPH_SCOPE)
    if "access_token" not in result:
        raise RuntimeError(f"Token ophalen mislukt: {result.get('error_description')}")
    return result["access_token"]


def fetch_all_pages(url: str, token: str) -> list[dict]:
    session = requests.Session()
    session.headers.update({
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
    })
    items: list[dict] = []
    next_url: str | None = url

    while next_url:
        resp = session.get(next_url, timeout=15)
        if resp.status_code == 429:
            wait_sec = int(resp.headers.get("Retry-After", "5"))
            time.sleep(wait_sec)
            continue
        resp.raise_for_status()
        payload = resp.json()
        items.extend(payload.get("value", []))
        next_url = payload.get("@odata.nextLink")
    return items


def main() -> None:
    token = get_access_token()
    endpoint = (
        "https://graph.microsoft.com/v1.0/users"
        "?$select=id,displayName,userPrincipalName,accountEnabled&$top=100"
    )
    users = fetch_all_pages(endpoint, token)
    disabled_count = sum(1 for u in users if not u.get("accountEnabled"))
    summary = {
        "total_users": len(users),
        "disabled_users": disabled_count,
        "sample": users[:3],
    }
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
```

Voer het script uit:

```bash safe
.venv/bin/python graph_list_users.py
```

## Voorbeeld

```text output
{
  "total_users": 248,
  "disabled_users": 19,
  "sample": [
    {
      "id": "00000000-0000-0000-0000-000000000001",
      "displayName": "Jeroen de Vries",
      "userPrincipalName": "j.devries@voorbeeld.nl",
      "accountEnabled": true
    }
  ]
}
```

## Veelvoorkomende fouten

- **Delegated in plaats van Application permissions toegekend**: Bij Client Credentials werkt alleen een Application permission met Admin Consent; anders geeft Graph `403 Forbidden` (`Authorization_RequestDenied`).
- **Verkeerde scope-notatie**: Het meegeven van losse scopes zoals `["User.Read.All"]` werkt niet bij `acquire_token_for_client()`. Gebruik altijd `["https://graph.microsoft.com/.default"]`.
- **Vergeten van `@odata.nextLink`**: Zonder lus op `@odata.nextLink` ontvang je maximaal één pagina (standaard 100 gebruikers) en ontbreken alle overige accounts stilzwijgend in je rapport.
- **Hardcoded client secrets in Git**: Sla nooit secrets op in code. Gebruik voor productie bij voorkeur een certificaat (`private_key` + `thumbprint`) of Azure Managed Identity in plaats van een client secret.

## Controle achteraf

Controleer of de app-registratie daadwerkelijk alleen leesrechten heeft en verifieer in Entra ID onder **Enterprise applications > Sign-in logs > Service principal sign-ins** of het tokenverzoek met status `Success` is geregistreerd. Test daarnaast of een ongeldige omgevingsvariabele een duidelijke foutmelding geeft in plaats van een lege lijst.

---
id: auto-py-kubernetes-client-pod-audit
title: Kubernetes-pods, CrashLoopBackOffs en ontbrekende resource-limits rapporteren met de Python kubernetes-client
category: automatisering
subcategory: Cloud en provisioning
description: Clusterbrede controles uitvoeren op Kubernetes-pods met CrashLoopBackOff, hoge restart counts en ontbrekende CPU/memory limits via de officiële Python kubernetes-client.
kind: script
platform: Python 3
difficulty: gemiddeld
tech: [Python, Kubernetes, kubernetes-client, Cloud]
tags: [Python, Kubernetes, pods, CrashLoopBackOff, resource-limits, audit, CoreV1Api, kubeconfig, monitoring, DevOps]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-py-docker-sdk-containers-beheren, auto-py-prometheus-client-custom-exporter, auto-py-jinja2-rapport-html-markdown]
status: practice
errorcodes: []
source: Kubernetes Python Client Documentation | https://github.com/kubernetes-client/python | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In drukke Kubernetes-clusters blijven pods soms urenlang in `CrashLoopBackOff` hangen of draaien workloads zonder `requests` en `limits`, wat bij piekbelasting tot OOMKills en node-instabiliteit leidt. Met de officiële Python `kubernetes`-client bevraag je de Kubernetes API rechtstreeks vanuit een beheerhost (`kubeconfig`) of een in-cluster `CronJob` om afwijkingen gestructureerd te rapporteren.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `config.load_incluster_config()` | Laadt ServiceAccount-token binnen een pod | Gebruik in Kubernetes `CronJobs` en operators |
| `config.load_kube_config()` | Laadt lokaal `~/.kube/config`-bestand | Ad-hoc audits vanaf een beheerwerkstation |
| `client.CoreV1Api()` | Client voor pods, namespaces en nodes | Opvragen van pod-specs en containerstatussen |
| `list_pod_for_all_namespaces()` | Haalt alle pods in het cluster op | Clusterbrede audit met optionele `field_selector` |
| `container_statuses` | Actuele runtime-status per container | Detecteren van `CrashLoopBackOff`, `OOMKilled` en `restart_count` |
| `container.resources.limits` | Ingestelde CPU- en geheugenlimieten | Controleren op ontbrekende `cpu`- of `memory`-limits |

## Stappenplan en voorbeeldscript

Installeer de officiële Kubernetes-client in een virtuele omgeving:

```bash change
python3 -m venv .venv
.venv/bin/pip install kubernetes
```

Sla het auditscript op als `k8s_pod_audit.py`. Het script werkt zowel lokaal met `kubeconfig` als binnen een cluster met een read-only `ServiceAccount`.

```python safe
#!/usr/bin/env python3
import argparse
import json
from kubernetes import client, config
from kubernetes.config.config_exception import ConfigException

SYSTEM_NAMESPACES = {"kube-system", "kube-public", "kube-node-lease"}


def load_k8s_config(context: str | None = None) -> None:
    try:
        config.load_incluster_config()
    except ConfigException:
        config.load_kube_config(context=context)


def audit_pods(include_system: bool, min_restarts: int) -> list[dict]:
    v1 = client.CoreV1Api()
    pods = v1.list_pod_for_all_namespaces(watch=False).items
    findings: list[dict] = []

    for pod in pods:
        ns = pod.metadata.namespace
        if not include_system and ns in SYSTEM_NAMESPACES:
            continue

        pod_issues: list[str] = []
        for container in pod.spec.containers:
            limits = (container.resources.limits or {}) if container.resources else {}
            if "cpu" not in limits or "memory" not in limits:
                pod_issues.append(f"missing_limits:{container.name}")

        for status in pod.status.container_statuses or []:
            waiting = status.state.waiting if status.state else None
            if waiting and waiting.reason in {"CrashLoopBackOff", "ImagePullBackOff", "ErrImagePull"}:
                pod_issues.append(f"{waiting.reason}:{status.name}")
            if status.restart_count >= min_restarts:
                pod_issues.append(f"high_restarts({status.restart_count}):{status.name}")

        if pod_issues:
            findings.append({
                "namespace": ns,
                "pod": pod.metadata.name,
                "phase": pod.status.phase,
                "node": pod.spec.node_name,
                "issues": pod_issues,
            })
    return findings


def main() -> None:
    parser = argparse.ArgumentParser(description="Audit Kubernetes-pods op crashes en limits")
    parser.add_argument("--context", default=None, help="Optionele kubeconfig-context")
    parser.add_argument("--include-system", action="store_true", help="Neem kube-system mee")
    parser.add_argument("--min-restarts", type=int, default=5, help="Drempel voor restart_count")
    args = parser.parse_args()

    load_k8s_config(args.context)
    report = audit_pods(args.include_system, args.min_restarts)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
```

Voer de audit uit tegen de actieve clustercontext:

```bash safe
.venv/bin/python k8s_pod_audit.py --min-restarts 3
```

## Voorbeeld

```text output
[
  {
    "namespace": "productie",
    "pod": "api-worker-7d9c6b4f9-x2k9p",
    "phase": "Running",
    "node": "worker-02",
    "issues": [
      "missing_limits:worker",
      "CrashLoopBackOff:worker",
      "high_restarts(7):worker"
    ]
  }
]
```

## Veelvoorkomende fouten

- **Ontbrekende RBAC-rechten bij in-cluster uitvoering**: Een standaard `ServiceAccount` mag geen pods opvragen in andere namespaces en krijgt `403 Forbidden`. Koppel een `ClusterRole` met uitsluitend `verbs: ["get", "list"]` op `resources: ["pods"]`.
- **Null-check vergeten op `container_statuses`**: Bij pods in status `Pending` is `pod.status.container_statuses` vaak `None`. Itereer daarom altijd met `or []`.
- **Geen paginatie op zeer grote clusters**: Bij duizenden pods kan één `list_pod_for_all_namespaces()`-call veel geheugen vragen. Gebruik in grote clusters de parameters `limit=500` en `_continue` in een lus.
- **Verkeerde kubeconfig-context**: Zonder `--context` gebruikt het script de `current-context`. Controleer dit vooraf om te voorkomen dat je tegen staging in plaats van productie rapporteert.

## Controle achteraf

Vergelijk de gevonden pods met `kubectl` om te bevestigen dat de API-uitkomst en RBAC-rechten kloppen:

```bash safe
kubectl auth can-i list pods --all-namespaces
kubectl get pods -A --field-selector=status.phase!=Succeeded | grep -E "CrashLoopBackOff|ImagePullBackOff"
```

---
id: auto-py-docker-sdk-containers-beheren
title: Docker-containers, images en health-statussen automatiseren via de Python docker SDK
category: automatisering
subcategory: Cloud en provisioning
description: Containers inspecteren op healthcheck-status, schijfruimte van ongebruikte images meten en herstelacties veilig automatiseren met de Python docker SDK.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, Docker, docker-sdk, Containers]
tags: [Python, Docker, docker-sdk, containers, healthcheck, images, monitoring, automatisering, Linux, DevOps]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-py-kubernetes-client-pod-audit, auto-py-prometheus-client-custom-exporter, python-systeembeheer]
status: practice
errorcodes: []
source: Docker SDK for Python Documentation | https://docker-py.readthedocs.io/en/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het parsen van `docker ps`- en `docker inspect`-tekstuitvoer in shellscripts is foutgevoelig wanneer kolommen of opmaak wijzigen. Met de officiële Python `docker` SDK praat je rechtstreeks met de Docker Engine API over `/var/run/docker.sock` (of een beveiligde TLS-socket). Zo bouw je betrouwbare inspectie- en onderhoudsscripts die `unhealthy` containers signaleren, image-digests vastleggen en veilig opruimacties kunnen uitvoeren.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `docker.from_env()` | Verbindt via `DOCKER_HOST` of lokale socket | Standaard initialisatie op Linux en Windows |
| `client.containers.list(all=True)` | Haalt draaiende en gestopte containers op | Volledig overzicht inclusief `exited`-containers |
| `container.attrs["State"]["Health"]` | Bevat actuele healthcheck-status en log | Detecteren van `unhealthy`-statussen |
| `client.images.list(filters={"dangling": True})` | Vindt losse `<none>`-images | In kaart brengen van verspilde schijfruimte |
| `client.images.prune()` | Verwijdert dangling images gecontroleerd | Automatisch opschonen na builds en deployments |
| `docker.errors.APIError` | Foutklasse voor Docker Engine-fouten | Nette foutafhandeling bij ontbrekende permissies of timeouts |

## Stappenplan en voorbeeldscript

Installeer de Docker SDK in een virtuele omgeving:

```bash change
python3 -m venv .venv
.venv/bin/pip install docker
```

Maak `docker_health_audit.py` aan om alle containers op status, healthcheck en herstartteller te rapporteren en optioneel dangling images op te ruimen met `--prune-dangling`:

```python safe
#!/usr/bin/env python3
import argparse
import json
import docker
from docker.errors import DockerException


def audit_docker(prune_dangling: bool) -> dict:
    client = docker.from_env(timeout=10)
    containers_report = []

    for c in client.containers.list(all=True):
        state = c.attrs.get("State", {})
        health = state.get("Health", {}).get("Status", "none")
        containers_report.append({
            "name": c.name,
            "image": c.image.tags[0] if c.image.tags else c.image.short_id,
            "status": c.status,
            "health": health,
            "restart_count": c.attrs.get("RestartCount", 0),
        })

    dangling_images = client.images.list(filters={"dangling": True})
    dangling_mb = round(sum(img.attrs.get("Size", 0) for img in dangling_images) / (1024 * 1024), 1)

    pruned_mb = 0.0
    if prune_dangling and dangling_images:
        res = client.images.prune(filters={"dangling": True})
        pruned_mb = round(res.get("SpaceReclaimed", 0) / (1024 * 1024), 1)

    unhealthy = [c["name"] for c in containers_report if c["health"] == "unhealthy"]
    return {
        "total_containers": len(containers_report),
        "unhealthy_containers": unhealthy,
        "dangling_images_count": len(dangling_images),
        "dangling_images_mb": dangling_mb,
        "pruned_mb": pruned_mb,
        "containers": containers_report,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Docker container- en image-audit")
    parser.add_argument("--prune-dangling", action="store_true", help="Verwijder dangling images")
    args = parser.parse_args()

    try:
        report = audit_docker(args.prune_dangling)
    except DockerException as exc:
        raise SystemExit(f"Docker-verbinding mislukt: {exc}") from exc

    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
```

Voer eerst een read-only audit uit zonder `--prune-dangling`:

```bash safe
.venv/bin/python docker_health_audit.py
```

## Voorbeeld

```text output
{
  "total_containers": 2,
  "unhealthy_containers": [
    "redis-cache"
  ],
  "dangling_images_count": 3,
  "dangling_images_mb": 412.5,
  "pruned_mb": 0.0,
  "containers": [
    {
      "name": "nginx-proxy",
      "image": "nginx:1.27-alpine",
      "status": "running",
      "health": "healthy",
      "restart_count": 0
    },
    {
      "name": "redis-cache",
      "image": "redis:7-alpine",
      "status": "running",
      "health": "unhealthy",
      "restart_count": 4
    }
  ]
}
```

## Veelvoorkomende fouten

- **`PermissionError` op `/var/run/docker.sock`**: De uitvoerende gebruiker heeft geen rechten op de Docker-socket. Voeg het service-account gecontroleerd toe aan de `docker`-groep (let op: dit geeft root-equivalente rechten) of gebruik rootless Docker.
- **Verwarring tussen `docker` en het oude pakket `docker-py`**: Installeer altijd `pip install docker` en nooit het verouderde `docker-py`; wanneer beide naast elkaar staan ontstaan importconflicten.
- **Ontbrekende `HEALTHCHECK` in Dockerfile**: Containers zonder geconfigureerde healthcheck hebben geen `Health`-sleutel in `State`. Vang dit netjes op met `.get("Health", {}).get("Status", "none")`.
- **Onbedoeld verwijderen van gebruikte images**: Gebruik bij `images.prune()` altijd `filters={"dangling": True}` zodat alleen losse tussenlagen worden verwijderd en geen getagde rollback-images.

## Controle achteraf

Vergelijk de gerapporteerde containers en schijfruimte met de Docker CLI:

```bash safe
docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Image}}"
docker system df
```

---
id: auto-py-psycopg-sqlalchemy-onderhoud
title: Database-onderhouds- en rapportagescripts veilig bouwen met Python psycopg en geparametriseerde queries
category: automatisering
subcategory: Python
description: PostgreSQL-onderhouds- en rapportagescripts veilig en idempotent schrijven met psycopg 3, context managers, geparametriseerde queries en psycopg.sql.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, PostgreSQL, psycopg, SQL]
tags: [Python, psycopg, PostgreSQL, SQL, geparametriseerde-queries, database-onderhoud, transacties, rapportage, security, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-sqlite3-scriptdata-bijhouden, auto-py-jinja2-rapport-html-markdown, python-systeembeheer]
status: practice
errorcodes: []
source: psycopg 3 Documentation | https://www.psycopg.org/psycopg3/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Periodieke databasecontroles — zoals het rapporteren van grote tabellen, dode tuples (bloat) of het opschonen van oude auditlogs — worden vaak snel met string-concatenatie in SQL gebouwd. Dat is kwetsbaar voor SQL-injectie en laat bij fouten half-afgewerkte transacties achter. Met `psycopg` (versie 3) gebruik je context managers voor automatische commits/rollbacks, strikte parameterbinding (`%s`) voor waarden en `psycopg.sql.Identifier` voor dynamische tabel- of schemanamen.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `psycopg.connect(conninfo)` | Opent verbinding via connection string of env-vars | Veilig verbinden met `sslmode=require` |
| `with conn:` | Context manager voor transactiebeheer | Automatische `COMMIT` bij succes en `ROLLBACK` bij fout |
| `row_factory=dict_row` | Geeft rijen als Python-dictionary terug | Direct bruikbaar voor JSON- en Jinja2-rapporten |
| `cur.execute(query, (val,))` | Bindt parameters veilig aan de serverzijde | Voorkomt SQL-injectie bij filterwaarden |
| `sql.SQL()` + `sql.Identifier()` | Escapet dynamische tabel- en kolomnamen | Veilig werken met variabele schema's of tabellen |
| `statement_timeout` | Begrenst uitvoertijd van één query in PostgreSQL | Voorkomt dat rapportagequeries productie blokkeren |

## Stappenplan en voorbeeldscript

Installeer `psycopg` met binaire libpq-ondersteuning in een virtuele omgeving:

```bash change
python3 -m venv .venv
.venv/bin/pip install "psycopg[binary]"
```

Gebruik standaard PostgreSQL-omgevingsvariabelen (`PGHOST`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGSSLMODE=require`) zodat wachtwoorden niet in code of proceslijsten verschijnen:

```bash change
export PGHOST="db01.intern.local"
export PGDATABASE="app_prod"
export PGUSER="svc_report"
export PGPASSWORD="<DB_PASSWORD>"
export PGSSLMODE="require"
```

Sla het onderhouds- en rapportagescript op als `pg_health_report.py`:

```python safe
#!/usr/bin/env python3
import argparse
import json
import psycopg
from psycopg import sql
from psycopg.rows import dict_row


def fetch_table_bloat(schema_name: str, min_dead_tuples: int, limit: int) -> list[dict]:
    query = """
        SELECT
            schemaname,
            relname AS table_name,
            n_live_tup,
            n_dead_tup,
            pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
            last_autovacuum
        FROM pg_stat_user_tables
        WHERE schemaname = %s
          AND n_dead_tup >= %s
        ORDER BY n_dead_tup DESC
        LIMIT %s;
    """
    with psycopg.connect(options="-c statement_timeout=10000") as conn:
        conn.read_only = True
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(query, (schema_name, min_dead_tuples, limit))
            rows = cur.fetchall()
            for row in rows:
                if row["last_autovacuum"] is not None:
                    row["last_autovacuum"] = row["last_autovacuum"].isoformat()
            return rows


def count_old_audit_rows(schema_name: str, table_name: str, retention_days: int) -> int:
    stmt = sql.SQL(
        "SELECT COUNT(*) AS cnt FROM {}.{} WHERE created_at < NOW() - make_interval(days => %s)"
    ).format(sql.Identifier(schema_name), sql.Identifier(table_name))

    with psycopg.connect(options="-c statement_timeout=10000") as conn:
        conn.read_only = True
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(stmt, (retention_days,))
            return cur.fetchone()["cnt"]


def main() -> None:
    parser = argparse.ArgumentParser(description="PostgreSQL tabel-bloat en retentierapport")
    parser.add_argument("--schema", default="public", help="PostgreSQL-schema")
    parser.add_argument("--min-dead", type=int, default=1000, help="Minimaal aantal dode tuples")
    parser.add_argument("--limit", type=int, default=10, help="Aantal tabellen in rapport")
    args = parser.parse_args()

    tables = fetch_table_bloat(args.schema, args.min_dead, args.limit)
    print(json.dumps({"schema": args.schema, "tables": tables}, indent=2))


if __name__ == "__main__":
    main()
```

Voer het rapportagescript uit:

```bash safe
.venv/bin/python pg_health_report.py --schema public --min-dead 500
```

## Voorbeeld

```text output
{
  "schema": "public",
  "tables": [
    {
      "schemaname": "public",
      "table_name": "audit_events",
      "n_live_tup": 482100,
      "n_dead_tup": 39420,
      "total_size": "318 MB",
      "last_autovacuum": "2026-12-08T03:14:22.418201+00:00"
    }
  ]
}
```

## Veelvoorkomende fouten

- **String-interpolatie (`f"..."`) voor waarden of tabelnamen**: Het direct invoegen van variabelen in SQL opent SQL-injectie. Gebruik altijd `%s`-placeholders voor waarden en `psycopg.sql.Identifier` voor schema- of tabelnamen.
- **Vergeten van de komma in een 1-tuple**: `cur.execute(stmt, (retention_days))` geeft een `TypeError` omdat `(x)` geen tuple is. Schrijf altijd `(retention_days,)` met een afsluitende komma.
- **Zware rapportages op de primaire database zonder timeout**: Zonder `statement_timeout` kan een langlopende `COUNT(*)` of join I/O en locks vasthouden. Stel altijd een strikte timeout in en draai rapportages bij voorkeur op een read-replica.
- **Onversleutelde verbinding toestaan**: Zonder `PGSSLMODE=require` of `verify-full` kan verkeer onversleuteld over het netwerk gaan.

## Controle achteraf

Verifieer met `psql` dat het gebruikte rapportage-account alleen leesrechten heeft en dat TLS actief is:

```bash safe
psql -c "SELECT current_user, inet_server_addr(), ssl FROM pg_stat_ssl JOIN pg_stat_activity USING (pid) WHERE pid = pg_backend_pid();"
```

---
id: auto-py-jinja2-rapport-html-markdown
title: Automatische Markdown- en HTML-rapportages genereren vanuit JSON-data met Python Jinja2
category: automatisering
subcategory: Python
description: Gestructureerde JSON-audituitvoer omzetten naar overzichtelijke Markdown- en veilige HTML-rapporten met Jinja2 autoescaping en eigen filters.
kind: script
platform: Python 3
difficulty: beginner
tech: [Python, Jinja2, JSON, Rapportage]
tags: [Python, Jinja2, Markdown, HTML, rapportage, JSON, templates, autoescape, automatisering, audit]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-jinja2-netwerkconfiguraties-genereren, auto-py-dnspython-spf-dmarc-audit, auto-py-cryptography-x509-cert-audit]
status: practice
errorcodes: []
source: Jinja2 Documentation | https://jinja.palletsprojects.com/en/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Auditscripts voor DNS, certificaten, Kubernetes of Active Directory produceren idealiter machine-leesbare JSON. Voor teamoverleggen, managementoverzichten of tickets wil je diezelfde JSON automatisch omzetten in een leesbaar Markdown-document of een opmaakvast HTML-rapport. Met `Jinja2` scheid je data en presentatie volledig en voorkom je XSS-problemen via ingebouwde `autoescape`.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `FileSystemLoader("templates")` | Laadt sjablonen vanuit een vaste map | Onderhoudbare scheiding van Python-code en lay-out |
| `select_autoescape(["html", "xml"])` | Escapet speciale tekens in HTML automatisch | Bescherming tegen HTML/script-injectie vanuit externe data |
| `StrictUndefined` | Geeft direct een fout bij ontbrekende variabelen | Voorkomt lege cellen door typefouten in sjablonen |
| `env.filters[...]` | Registreert herbruikbare opmaakfuncties | Datumnotatie, statusbadges of afronding in sjablonen |
| `trim_blocks` / `lstrip_blocks` | Verwijdert overbodige witregels bij `{% %}` | Strakke Markdown-tabellen zonder lege regels |
| `template.render(**context)` | Genereert de uiteindelijke tekstuitvoer | Wegschrijven naar `.md` of `.html` artefacten |

## Stappenplan en voorbeeldscript

Installeer `Jinja2` in een virtuele omgeving:

```bash change
python3 -m venv .venv
.venv/bin/pip install Jinja2
```

Maak een map `templates/` aan met een Markdown-sjabloon `templates/audit_report.md.j2`:

```text
# {{ title }}

Gegenereerd op: {{ generated_at }}
Totaal gecontroleerd: {{ items | length }} | Afwijkingen: {{ failed_count }}

| Item | Status | Details |
| --- | --- | --- |
{% for row in items -%}
| {{ row.name }} | {{ row.status | upper }} | {{ row.detail }} |
{% endfor %}
```

Maak daarna `render_report.py` dat zowel Markdown als HTML kan renderen op basis van een JSON-invoerbestand:

```python safe
#!/usr/bin/env python3
import argparse
import datetime
import json
from pathlib import Path
from jinja2 import Environment, FileSystemLoader, StrictUndefined, select_autoescape


def build_environment(template_dir: Path) -> Environment:
    env = Environment(
        loader=FileSystemLoader(str(template_dir)),
        autoescape=select_autoescape(enabled_extensions=("html", "htm", "xml")),
        undefined=StrictUndefined,
        trim_blocks=True,
        lstrip_blocks=True,
    )
    return env


def render_report(data_path: Path, template_dir: Path, template_name: str, out_path: Path, title: str) -> None:
    items = json.loads(data_path.read_text(encoding="utf-8"))
    failed_count = sum(1 for item in items if item.get("status", "").lower() != "ok")

    env = build_environment(template_dir)
    template = env.get_template(template_name)
    rendered = template.render(
        title=title,
        generated_at=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        items=items,
        failed_count=failed_count,
    )
    out_path.write_text(rendered, encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Render JSON-audit naar Markdown of HTML")
    parser.add_argument("--input", type=Path, required=True, help="Pad naar JSON-invoer")
    parser.add_argument("--templates", type=Path, default=Path("templates"), help="Sjablonenmap")
    parser.add_argument("--template", default="audit_report.md.j2", help="Sjabloonbestand")
    parser.add_argument("--output", type=Path, required=True, help="Uitvoerbestand")
    parser.add_argument("--title", default="Dagelijks Beheerrapport", help="Titel van het rapport")
    args = parser.parse_args()

    render_report(args.input, args.templates, args.template, args.output, args.title)
    print(f"Rapport geschreven naar {args.output}")


if __name__ == "__main__":
    main()
```

Genereer een Markdown-rapport vanuit een voorbeeldbestand `audit.json`:

```bash change
.venv/bin/python render_report.py --input audit.json --template audit_report.md.j2 --output rapport.md --title "Certificaat- en DNS-audit"
```

## Voorbeeld

```text output
# Certificaat- en DNS-audit

Gegenereerd op: 2026-12-09 08:00 UTC
Totaal gecontroleerd: 2 | Afwijkingen: 1

| Item | Status | Details |
| --- | --- | --- |
| portaal.voorbeeld.nl | OK | 54 dagen geldig (TLSv1.3) |
| parkeerdomein.nl | WARNING | DMARC-record ontbreekt |
```

## Veelvoorkomende fouten

- **`autoescape` uitgeschakeld bij HTML-rapporten**: Zonder `select_autoescape` kunnen waarden uit externe DNS-records, certificaten of pod-logs rauwe tags in je HTML-rapport injecteren.
- **Lege regels in Markdown-tabellen**: Zonder `trim_blocks=True` en `lstrip_blocks=True` plaatst een `{% for %}`-lus extra witregels tussen tabelrijen, waardoor Markdown-parsers de tabel breken.
- **Stilzwijgend ontbrekende velden**: Standaard rendert Jinja2 een niet-bestaande variabele als lege string. Stel altijd `undefined=StrictUndefined` in zodat een ontbrekende JSON-sleutel direct wordt opgemerkt.
- **UTF-8-codering vergeten op Windows**: Geef bij `read_text` en `write_text` altijd expliciet `encoding="utf-8"` op om `UnicodeEncodeError` op Windows-systemen te voorkomen.

## Controle achteraf

Controleer of het gegenereerde bestand niet leeg is en of speciale tekens in HTML-sjablonen correct zijn ge-escaped:

```bash safe
cat rapport.md
```

Test daarnaast met een ontbrekende sleutel in een test-JSON of `StrictUndefined` netjes een `jinja2.exceptions.UndefinedError` oplevert.

---
id: auto-py-prometheus-client-custom-exporter
title: Een eigen lichtgewicht Prometheus-metrics-exporter schrijven in Python met prometheus_client
category: automatisering
subcategory: Python
description: Eigen operationele statusmetingen als Prometheus-metrics publiceren via een HTTP-eindpunt met Python prometheus_client, Gauge, Counter en systemd.
kind: procedure
platform: Python 3
difficulty: gemiddeld
tech: [Python, Prometheus, prometheus_client, Monitoring]
tags: [Python, Prometheus, prometheus_client, exporter, metrics, Gauge, Counter, monitoring, observability, systemd]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-http-checker-webhook-melding-statuscode-latency, auto-py-kubernetes-client-pod-audit, auto-py-docker-sdk-containers-beheren]
status: practice
errorcodes: []
source: Prometheus Python Client Documentation | https://prometheus.github.io/client_python/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke interne applicatie, back-upjob of licentieserver beschikt over een standaard Prometheus-exporter. Met de officiële bibliotheek `prometheus_client` schrijf je in enkele tientallen regels Python een lichtgewicht HTTP-exporter die actuele statuswaarden (zoals dagen tot certificaatverloop, wachtrijlengte of recente back-upstatus) op `/metrics` aanbiedt voor Prometheus-scraping en Alertmanager-regels.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch gebruik |
| --- | --- | --- |
| `start_http_server(port, addr)` | Start een ingebouwde HTTP-server op `/metrics` | Bind op `127.0.0.1` of een intern beheer-IP |
| `Gauge` | Meetwaarde die kan stijgen en dalen | Wachtrijlengte, beschikbare schijfruimte, resterende dagen |
| `Counter` | Monotoon stijgende teller | Aantal uitgevoerde checks of opgetreden fouten |
| `Histogram` | Meet verdeling in buckets (latency) | Responstijden van interne checks of API-aanroepen |
| `labels(...)` | Voegt dimensies toe aan een metric | Onderscheid maken per `target`, `service` of `env` |
| `CollectorRegistry` | Geïsoleerd register voor eigen metrics | Voorkomt overbodige Python-GC-metrics als je die niet wilt |

## Stappenplan en voorbeeldscript

Installeer `prometheus-client` in een virtuele omgeving:

```bash change
python3 -m venv .venv
.venv/bin/pip install prometheus-client
```

Schrijf `backup_status_exporter.py`. De exporter leest periodiek de leeftijd en uitkomst van een back-upstatusbestand uit en publiceert die als Prometheus-metrics op poort `9108`:

```python safe
#!/usr/bin/env python3
import json
import os
import signal
import sys
import time
from pathlib import Path
from prometheus_client import CollectorRegistry, Counter, Gauge, start_http_server

STATUS_FILE = Path(os.getenv("BACKUP_STATUS_FILE", "/var/lib/beheer/backup-status.json"))
LISTEN_ADDR = os.getenv("EXPORTER_ADDR", "127.0.0.1")
LISTEN_PORT = int(os.getenv("EXPORTER_PORT", "9108"))
POLL_SECONDS = int(os.getenv("POLL_SECONDS", "30"))

registry = CollectorRegistry()
backup_success = Gauge(
    "beheer_backup_last_success",
    "1 als de laatste back-up is geslaagd, anders 0",
    ["job"],
    registry=registry,
)
backup_age_seconds = Gauge(
    "beheer_backup_age_seconds",
    "Leeftijd in seconden sinds de laatste succesvolle back-up",
    ["job"],
    registry=registry,
)
scrape_errors = Counter(
    "beheer_exporter_poll_errors_total",
    "Aantal mislukte inleesacties van het statusbestand",
    registry=registry,
)


def update_metrics() -> None:
    try:
        data = json.loads(STATUS_FILE.read_text(encoding="utf-8"))
        now = time.time()
        for job_name, info in data.items():
            ok = 1 if info.get("status") == "ok" else 0
            last_ts = float(info.get("timestamp", 0))
            backup_success.labels(job=job_name).set(ok)
            backup_age_seconds.labels(job=job_name).set(max(0.0, now - last_ts))
    except (OSError, ValueError, TypeError):
        scrape_errors.inc()


def handle_sigterm(_signum, _frame) -> None:
    sys.exit(0)


def main() -> None:
    signal.signal(signal.SIGTERM, handle_sigterm)
    start_http_server(LISTEN_PORT, addr=LISTEN_ADDR, registry=registry)
    while True:
        update_metrics()
        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
```

Start de exporter voor een test op een lokale poort:

```bash change
BACKUP_STATUS_FILE=./backup-status.json .venv/bin/python backup_status_exporter.py
```

Voeg daarna een scrape-target toe in `prometheus.yml`:

```yaml
scrape_configs:
  - job_name: beheer_backup_exporter
    scrape_interval: 30s
    static_configs:
      - targets: ["127.0.0.1:9108"]
```

## Voorbeeld

```text output
# HELP beheer_backup_last_success 1 als de laatste back-up is geslaagd, anders 0
# TYPE beheer_backup_last_success gauge
beheer_backup_last_success{job="postgres_prod"} 1.0
beheer_backup_last_success{job="fileserver_nas"} 0.0
# HELP beheer_backup_age_seconds Leeftijd in seconden sinds de laatste succesvolle back-up
# TYPE beheer_backup_age_seconds gauge
beheer_backup_age_seconds{job="postgres_prod"} 1842.5
beheer_backup_age_seconds{job="fileserver_nas"} 91402.1
# HELP beheer_exporter_poll_errors_total Aantal mislukte inleesacties van het statusbestand
# TYPE beheer_exporter_poll_errors_total counter
beheer_exporter_poll_errors_total 0.0
```

## Veelvoorkomende fouten

- **Hoge cardinaliteit in labels**: Zet nooit unieke waarden zoals timestamps, volledige foutmeldingen of willekeurige UUID's in een label. Dat veroorzaakt geheugenexplosie in Prometheus TSDB.
- **Zware checks direct tijdens HTTP-scrape uitvoeren**: Als een externe check langer duurt dan `scrape_timeout` (standaard 10s), markeert Prometheus de exporter als `DOWN`. Werk waarden bij in een achtergrondlus zoals hierboven of via een aparte cache.
- **Onbedoeld luisteren op `0.0.0.0` zonder firewall**: Bind bij voorkeur op `127.0.0.1` of een specifiek intern beheer-IP en scherm de poort af met `ufw` of `nftables`.
- **Verkeerd metrictype kiezen**: Gebruik een `Counter` (eindigend op `_total`) voor optellende fouten en een `Gauge` voor waarden die ook omlaag kunnen gaan; een `Counter` mag nooit verlaagd worden.

## Controle achteraf

Haal het `/metrics`-eindpunt op met `curl` en controleer dat HTTP 200 en geldige Prometheus-regels terugkomen:

```bash safe
curl -fsS http://127.0.0.1:9108/metrics | grep "^beheer_"
```

Draai de exporter in productie onder `systemd` met een niet-geprivilegieerd service-account en `Restart=on-failure`.
