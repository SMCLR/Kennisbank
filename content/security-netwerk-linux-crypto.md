---
id: openssl-lab-ca-root-servercertificaat
title: Een eigen lab-CA bouwen met openssl: root-CA en servercertificaat
category: security
subcategory: PKI en certificaten
description: Stap voor stap een eigen root-CA en een door die CA ondertekend servercertificaat met SAN maken in een testomgeving, controleren met openssl verify en als vertrouwd toevoegen op een Linux-client.
kind: procedure
platform: Linux (OpenSSL 1.1.1 of nieuwer)
version: OpenSSL 1.1.1 en 3.x; uitvoerteksten verschillen per versie
difficulty: gevorderd
tech: [OpenSSL, PKI, X.509, Linux]
tags: [eigen ca, lab ca, private ca, root ca, openssl, x509, servercertificaat, san, subjectaltname, extfile, openssl verify, ca vertrouwen, update-ca-certificates, self-signed, ondertekenen, pki lab, certificaatautoriteit]
wp: [P2-K2-W1, B1-K2-W2]
related: [pki-certificaten-uitleg, tls-certificaten-openssl, linux-security-tls-chain-intermediate, linux-security-tls-private-key-permissions, cryptografische-sleutels-levenscyclus, adcs-enterprise-ca-concept-installatie]
rights: OpenSSL is open source (Apache 2.0)
status: practice
errorcodes: [unable to get local issuer certificate, self-signed certificate]
source: OpenSSL documentatie | https://www.openssl.org/docs/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Met een eigen certificaatautoriteit (CA) leer je hoe vertrouwen in PKI werkt: een root-CA tekent een servercertificaat, en clients die de root vertrouwen accepteren dat servercertificaat. In een lab kun je dit zonder externe partij doen.

> [!WAARSCHUWING] Gebruik deze procedure alleen voor een lab of testomgeving. Een productie-CA vraagt om een offline root, een intermediate CA, intrekking (CRL/OCSP), een beleid en bewaakte sleutelopslag. Voor Windows-omgevingen: zie het AD CS-artikel.

## Wanneer gebruik je dit?

- Je wilt HTTPS testen op een interne labserver zonder publieke CA.
- Je oefent met certificaatketens, SAN-fouten en het vertrouwen van een CA op een client.
- Je wilt begrijpen wat `unable to get local issuer certificate` betekent door het zelf te veroorzaken en op te lossen.

## Voorbereiding

Werkmap met strikte rechten. Alle bestanden blijven in het lab; de root-sleutel verlaat deze map nooit.

```bash change
mkdir -p ~/ca-lab && cd ~/ca-lab
umask 077
```

Configuratie voor de root-CA. De extensies `CA:TRUE` en `keyCertSign` maken het certificaat geschikt om andere certificaten te tekenen.

```bash change
cat > root.cnf <<'EOF'
[req]
distinguished_name = dn
x509_extensions = v3_ca
prompt = no
[dn]
C = NL
O = Lab
CN = Lab Root CA
[v3_ca]
basicConstraints = critical,CA:TRUE
keyUsage = critical,keyCertSign,cRLSign
subjectKeyIdentifier = hash
EOF
```

## Stap 1: root-sleutel en root-certificaat

```bash change
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out root.key
openssl req -x509 -new -key root.key -sha256 -days 3650 -config root.cnf -out root.crt
```

## Stap 2: servercertificaat aanvragen (CSR)

```bash change
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out web01.key
openssl req -new -key web01.key -subj "/C=NL/O=Lab/CN=web01.lab.test" -out web01.csr
```

## Stap 3: de CSR ondertekenen met de root-CA

Een CSR neemt je SAN-extensie niet automatisch over bij `openssl x509 -req`; geef de extensies daarom via een extfile mee.

```bash change
cat > web01.ext <<'EOF'
basicConstraints = CA:FALSE
keyUsage = digitalSignature
extendedKeyUsage = serverAuth
subjectAltName = DNS:web01.lab.test,IP:192.168.56.20
EOF
openssl x509 -req -in web01.csr -CA root.crt -CAkey root.key -CAcreateserial -out web01.crt -days 397 -sha256 -extfile web01.ext
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256` | Maakt een elliptische-curve sleutel (P-256) |
| `req -x509 -new` | Maakt direct een zelfondertekend certificaat in plaats van een CSR |
| `-config root.cnf` | Leest naam en extensies uit het configuratiebestand |
| `x509 -req -CA -CAkey` | Tekent een CSR met de opgegeven CA |
| `-CAcreateserial` | Maakt het serienummerbestand (`root.srl`) aan |
| `-extfile` | Bestand met de extensies die in het certificaat komen |
| `-days 397` | Geldigheid; kort houden is beter en volgt de publieke limiet van ongeveer 13 maanden |

## Controle achteraf

```bash safe
openssl verify -CAfile root.crt web01.crt
openssl x509 -in web01.crt -noout -subject -issuer -dates -ext subjectAltName
```

```text output
web01.crt: OK
```

Gebruik het certificaat in een testserver en controleer vanaf de client:

```bash safe
openssl s_client -connect 192.168.56.20:443 -servername web01.lab.test -CAfile root.crt </dev/null 2>/dev/null | grep "Verify return code"
```

Bij succes staat er `Verify return code: 0 (ok)`.

## Root-CA vertrouwen op een Debian/Ubuntu-client

Het bestand moet de extensie `.crt` hebben, anders negeert `update-ca-certificates` het.

```bash change admin
sudo cp root.crt /usr/local/share/ca-certificates/lab-root.crt
sudo update-ca-certificates
```

> [!LET OP] Een extra vertrouwde root geldt voor alle sites op die client. Voeg een lab-root nooit toe aan productiemachines en verwijder hem na de oefening weer (`sudo rm /usr/local/share/ca-certificates/lab-root.crt && sudo update-ca-certificates --fresh`).

## Veelvoorkomende fouten

| Melding of symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `unable to get local issuer certificate` | Client vertrouwt de root niet | `-CAfile root.crt` meegeven of root installeren |
| Browser meldt naam komt niet overeen | SAN ontbreekt of bevat een andere hostnaam | `web01.ext` aanpassen en opnieuw ondertekenen |
| `update-ca-certificates` toont `0 added` | Bestand heet niet `.crt` of staat in de verkeerde map | Hernoemen en opnieuw uitvoeren |
| Certificaat te lang geldig geweigerd | Sommige clients weigeren zeer lange looptijden | Looptijd verkorten tot circa 397 dagen |

## Opruimen

De sleutelbestanden in de labmap bevatten echte private keys. Verwijder de map na de oefening met `rm -r ~/ca-lab` (destructief; alleen de labmap).
---
id: openssl-csr-aanmaken-sleutel-match-controleren
title: Een CSR met SAN aanmaken en sleutel, CSR en certificaat laten matchen
category: security
subcategory: PKI en certificaten
description: Een private key en certificate signing request met SubjectAltName maken, de inhoud controleren en vaststellen of key, CSR en certificaat bij elkaar horen.
kind: procedure
platform: Linux (OpenSSL 1.1.1 of nieuwer)
version: OpenSSL 1.1.1 en 3.x
difficulty: gemiddeld
tech: [OpenSSL, X.509, CSR]
tags: [csr, certificate signing request, openssl req, subjectaltname, san, private key, key matcht niet, key mismatch, self-signed testcertificaat, aanvraag certificaat, certificaat aanvragen, publieke sleutel hash, nodes, noenc]
wp: [P2-K2-W1, B1-K2-W2]
related: [tls-certificaten-openssl, openssl-lab-ca-root-servercertificaat, linux-security-tls-private-key-permissions, linux-ops-certificate-renewal-request, linux-security-cert-renewal-key-continuity, pki-certificaten-uitleg]
rights: OpenSSL is open source (Apache 2.0)
status: practice
errorcodes: [key values mismatch]
source: OpenSSL documentatie | https://www.openssl.org/docs/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een certificaataanvraag (CSR) bevat je publieke sleutel en de gewenste namen. De CA tekent die en levert een certificaat terug. Dit artikel laat zien hoe je een goede CSR maakt, controleert wat erin staat en later bewijst dat het ontvangen certificaat bij jouw private key hoort.

## Wanneer gebruik je dit?

- Je vraagt een certificaat aan bij een interne of publieke CA die een CSR nodig heeft.
- Een webserver weigert te starten met een melding dat key en certificaat niet bij elkaar horen.
- Je wilt controleren of een CSR de juiste hostnamen (SAN) bevat voordat je hem indient.

## Procedure

Maak een private key. Houd hem leesbaar voor de eigenaar alleen; de key hoort nooit in een ticket of mail.

```bash change
umask 077
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out web01.key
```

Maak de CSR met SAN-namen. `-addext` werkt vanaf OpenSSL 1.1.1.

```bash change
openssl req -new -key web01.key -subj "/C=NL/O=Voorbeeld BV/CN=web01.voorbeeld.nl" -addext "subjectAltName=DNS:web01.voorbeeld.nl,DNS:www.voorbeeld.nl" -out web01.csr
```

> [!INFO] Moderne clients kijken naar de SAN-lijst en negeren de CN bij de naamcontrole. Zet daarom elke hostnaam in de SAN, ook de naam die je in de CN zet.

## Inhoud en handtekening van de CSR controleren

```bash safe
openssl req -in web01.csr -noout -text | grep -E "Subject:|DNS:|Public-Key"
openssl req -in web01.csr -noout -verify
```

`-verify` controleert de zelfhandtekening van de CSR; de exacte meldingstekst verschilt per OpenSSL-versie, maar bevat `verify OK` bij succes.

## Matchcontrole: horen key, CSR en certificaat bij elkaar?

Vergelijk de hash van de publieke sleutel uit elk bestand. Alle drie moeten dezelfde waarde geven.

```bash safe
openssl pkey -in web01.key -pubout | openssl sha256
openssl req -in web01.csr -noout -pubkey | openssl sha256
openssl x509 -in web01.crt -noout -pubkey | openssl sha256
```

```text output
SHA2-256(stdin)= 3f1c...e9a2
SHA2-256(stdin)= 3f1c...e9a2
SHA2-256(stdin)= 3f1c...e9a2
```

De hashwaarden hierboven zijn ingekort voorbeeldwaarden. Het voorvoegsel in de uitvoer verschilt per OpenSSL-versie (`(stdin)=` in 1.1.1); vergelijk alleen de hexwaarde.

## Snel een zelfondertekend testcertificaat maken

Alleen voor tests, niet voor productie. In OpenSSL 3 mag `-noenc` worden gebruikt; `-nodes` werkt nog als oudere schrijfwijze.

```bash change
openssl req -x509 -newkey rsa:3072 -nodes -keyout test.key -out test.crt -days 30 -subj "/CN=test.lab.test" -addext "subjectAltName=DNS:test.lab.test"
```

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `key values mismatch` bij starten van de server | Certificaat hoort bij een andere key (bijvoorbeeld nieuwe key gegenereerd na de aanvraag) | Hashes vergelijken; certificaat opnieuw laten uitgeven voor de juiste CSR |
| CA wijst CSR af vanwege ontbrekende naam | Alleen CN ingevuld, geen SAN | CSR opnieuw maken met `-addext subjectAltName=...` |
| `-addext` onbekende optie | Zeer oude OpenSSL-versie | Upgraden of een configbestand met `req_extensions` gebruiken |
| Wachtwoordprompt bij elke serverstart | Key is met passphrase beveiligd | Bewuste keuze; of een key zonder passphrase met strikte bestandsrechten gebruiken |

## Controle achteraf

- `openssl x509 -in web01.crt -noout -ext subjectAltName` toont dezelfde namen als de CSR.
- De hashes van key en certificaat zijn gelijk.
- De key heeft modus 600: `ls -l web01.key`.

> [!WAARSCHUWING] Mail nooit een private key naar een CA of collega. Een CA heeft alleen de CSR nodig. Is een key toch gedeeld, behandel hem dan als gelekt en genereer een nieuwe.
---
id: openssl-pkcs12-pem-der-formaten-converteren
title: Certificaten en sleutels converteren tussen PEM, DER en PKCS#12 (PFX)
category: security
subcategory: PKI en certificaten
description: Herkennen in welk formaat een certificaat of sleutel staat en veilig converteren tussen PEM, DER en PKCS#12 met openssl, inclusief het bundelen van key en keten.
kind: reference
platform: Linux (OpenSSL 1.1.1 of nieuwer)
version: OpenSSL 1.1.1 en 3.x
difficulty: gemiddeld
tech: [OpenSSL, X.509, PKCS#12]
tags: [pem, der, pfx, p12, pkcs12, crt, cer, key, certificaat converteren, certificate conversion, base64, begin certificate, openssl pkcs12, import export, iis, java keystore, bundel, keten, chain]
wp: [P2-K2-W1, B1-K2-W2]
related: [tls-certificaten-openssl, openssl-csr-aanmaken-sleutel-match-controleren, certutil-certificaten-beheer-windows, linux-security-tls-chain-intermediate, pki-certificaten-uitleg]
rights: OpenSSL is open source (Apache 2.0)
status: practice
errorcodes: []
source: OpenSSL documentatie | https://www.openssl.org/docs/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Certificaten bestaan in meerdere bestandsformaten. Linux-webservers verwachten meestal PEM, Windows en veel appliances werken met PFX (PKCS#12), en sommige systemen leveren DER. Dit artikel helpt je het formaat herkennen en omzetten zonder dat je een private key onbedoeld ontsleutelt of deelt.

## Formaten herkennen

| Formaat | Kenmerk | Veelvoorkomende extensies |
| --- | --- | --- |
| PEM | Leesbare tekst met `-----BEGIN CERTIFICATE-----` en base64 | `.pem`, `.crt`, `.cer`, `.key` |
| DER | Binair, geen leesbare tekst | `.der`, `.cer`, `.crt` |
| PKCS#12 | Binair containerbestand met key, certificaat en keten, met wachtwoord | `.pfx`, `.p12` |

De extensie zegt weinig; `.cer` kan PEM of DER zijn. Kijk naar de inhoud.

```bash safe
head -n 1 certificaat.cer
file certificaat.cer
```

## Conversies

DER naar PEM en terug (publiek certificaat, geen geheim):

```bash change
openssl x509 -in certificaat.cer -inform DER -out certificaat.pem -outform PEM
openssl x509 -in certificaat.pem -outform DER -out certificaat.der
```

Key, certificaat en keten bundelen in een PFX, bijvoorbeeld voor import in Windows of IIS. Je wordt om een exportwachtwoord gevraagd.

```bash change
openssl pkcs12 -export -inkey web01.key -in web01.crt -certfile keten.pem -name "web01" -out web01.pfx
```

Inhoud van een PFX bekijken zonder iets uit te pakken:

```bash safe
openssl pkcs12 -in web01.pfx -info -noout
```

Certificaat en key uit een PFX halen. In OpenSSL 3 heet de optie `-noenc` (oudere versies: `-nodes`); de key komt dan ongeversleuteld in het bestand.

```bash change
openssl pkcs12 -in web01.pfx -clcerts -nokeys -out web01.crt
openssl pkcs12 -in web01.pfx -nocerts -noenc -out web01.key
chmod 600 web01.key
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-inform` / `-outform` | Invoer- en uitvoerformaat (PEM of DER) |
| `pkcs12 -export` | Bouwt een PFX |
| `-certfile` | Extra certificaten (intermediates) in de PFX |
| `-clcerts` | Alleen het clientcertificaat, niet de keten |
| `-nokeys` / `-nocerts` | Sla private key respectievelijk certificaten over |
| `-name` | Vriendelijke naam in de PFX |

## Voorbeeld uit de praktijk

De IIS-beheerder wil `web01.voorbeeld.nl` op een Windows-server zetten, jij hebt `web01.key`, `web01.crt` en `keten.pem` op Linux. Je maakt `web01.pfx` met het exportcommando hierboven, stuurt het bestand via een beveiligd kanaal en deelt het wachtwoord via een ander kanaal.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `unable to load certificate` | Verkeerd `-inform` | DER met `-inform DER` lezen |
| PFX mist de intermediate | `-certfile` vergeten | Opnieuw exporteren met keten |
| Oudere software kan PFX niet importeren | OpenSSL 3 gebruikt modernere versleuteling dan oude importers verwachten | VERIFIEER de importeerder-versie; eerst bijwerken is beter dan zwakke algoritmes forceren |
| Key staat zonder wachtwoord op schijf na uitpakken | `-noenc` bewust ontsleutelt | Rechten 600 en bestand na gebruik verwijderen |

> [!VERIFIEER] Het gedrag van PKCS#12-algoritmes bij oudere importeurs (Java, oudere Windows-versies) hangt van de combinatie af; test de import in een labomgeving voordat je een productiecertificaat verandert.

## Controle achteraf

- `openssl x509 -in web01.crt -noout -subject -dates` toont het verwachte certificaat.
- Vergelijk de publieke-sleutelhash van PFX-inhoud en key (zie het CSR-matchartikel).
- Verwijder tijdelijke ontsleutelde keys en PFX-kopieen na het importeren.

> [!GEVAAR] Een PFX en een uitgepakte key bevatten je private key. Bewaar ze niet in e-mail, tickets of gedeelde mappen zonder toegangscontrole.
---
id: tls-intrekking-crl-ocsp-stapling-controleren
title: Certificaatintrekking controleren: CRL, OCSP en OCSP-stapling
category: security
subcategory: TLS
description: Uitleg van CRL, OCSP en OCSP-stapling, met openssl-controles op een eigen server en een nginx-voorbeeld voor stapling.
kind: concept
platform: Linux, nginx
version: OpenSSL 1.1.1 en 3.x; nginx 1.x
difficulty: gevorderd
tech: [OpenSSL, nginx, TLS, PKI]
tags: [crl, ocsp, ocsp stapling, ssl_stapling, revocation, intrekking, certificate revocation list, must-staple, aia, certificaat ingetrokken, openssl ocsp, s_client -status, revocation check, crl distribution points]
wp: [P2-K2-W1, B1-K2-W2]
related: [pki-certificaten-uitleg, tls-certificaten-openssl, linux-security-tls-chain-intermediate, tls-certificaatverlenging-levenscyclus, tls-handshake-stappen-uitleg, linux-security-https-hsts-server-check]
rights: OpenSSL en nginx zijn open source
status: unverified
errorcodes: [OCSP response: no response sent]
source: nginx ngx_http_ssl_module documentatie | https://nginx.org/en/docs/http/ngx_http_ssl_module.html | official | niet live gecontroleerd (2026-12)
source: OpenSSL documentatie | https://www.openssl.org/docs/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een certificaat kan voor het einde van de geldigheid ongeldig worden, bijvoorbeeld na een gelekte private key. Intrekking (revocation) laat clients dat weten. Dit artikel legt de drie mechanismen uit en laat zien hoe je op je eigen server controleert wat een client te zien krijgt.

## Drie mechanismen

| Mechanisme | Werking | Nadeel |
| --- | --- | --- |
| CRL | CA publiceert een lijst met ingetrokken serienummers; de client downloadt hem | Lijsten kunnen groot zijn en zijn niet actueel |
| OCSP | Client vraagt de CA live of een serienummer nog geldig is | Extra verbinding, privacy-lek naar de CA, vertraging |
| OCSP-stapling | De server haalt zelf het OCSP-antwoord op en stuurt het mee in de TLS-handshake | Server moet de CA kunnen bereiken |

> [!INFO] De uitkomst `good` betekent: niet ingetrokken. Veel browsers en clients nemen een mislukte OCSP-opvraag niet hard; intrekking beschermt dus niet altijd even sterk als je denkt. Korte certificaatlooptijden zijn een belangrijke aanvulling.

> [!VERIFIEER] Een deel van de publieke CA's is gestopt met OCSP en gebruikt CRL's of korte looptijden (onder meer Let's Encrypt kondigde dit aan). Controleer bij je eigen CA of het certificaat nog een OCSP-adres bevat voordat je stapling instelt.

## Wat zegt mijn certificaat?

Kijk of het certificaat een OCSP-adres en CRL-locatie bevat.

```bash safe
openssl x509 -in web01.crt -noout -ocsp_uri
openssl x509 -in web01.crt -noout -text | grep -A4 "CRL Distribution"
```

Een leeg antwoord bij `-ocsp_uri` betekent dat het certificaat geen OCSP-adres heeft; dan is stapling zinloos.

## Wat levert mijn server?

```bash safe
openssl s_client -connect www.voorbeeld.nl:443 -servername www.voorbeeld.nl -status </dev/null 2>/dev/null | grep -A 8 "OCSP"
```

```text output
OCSP response: no response sent
```

Staat er `OCSP Response Status: successful`, dan werkt stapling. De regel `no response sent` betekent dat de server geen gestapeld antwoord meegeeft.

## OCSP handmatig opvragen

Je hebt het certificaat en het uitgevers-certificaat nodig. Gebruik het adres uit de eerste controle.

```bash safe
openssl ocsp -issuer keten.pem -cert web01.crt -url http://ocsp.voorbeeld-ca.example -resp_text
```

Het antwoord bevat per certificaat `good`, `revoked` of `unknown`.

## CRL bekijken

```bash safe
curl -s -o ca.crl http://crl.voorbeeld-ca.example/ca.crl
openssl crl -inform DER -in ca.crl -noout -lastupdate -nextupdate
```

Staat het bestand als PEM, dan laat je `-inform DER` weg of gebruikt je `-inform PEM`.

## OCSP-stapling in nginx

In het servergedeelte van de HTTPS-site. `ssl_trusted_certificate` bevat de keten van de uitgever; `resolver` is nodig zodat nginx het OCSP-adres kan opzoeken.

```nginx change
ssl_stapling on;
ssl_stapling_verify on;
ssl_trusted_certificate /etc/ssl/voorbeeld/keten.pem;
resolver 192.168.56.2 valid=300s;
```

Test de configuratie en laad opnieuw:

```bash change admin
sudo nginx -t && sudo systemctl reload nginx
```

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Geen gestapeld antwoord direct na herladen | nginx haalt het antwoord pas bij de eerste verbindingen op | Een paar keer verbinden en opnieuw testen |
| `no response sent` blijft | Geen OCSP-adres in certificaat, resolver ontbreekt of firewall blokkeert uitgaand verkeer | Eerst `-ocsp_uri`, dan DNS en firewall controleren |
| `ssl_stapling_verify` waarschuwt over de keten | Intermediate ontbreekt in `ssl_trusted_certificate` | Volledige keten opgeven |

## Controle achteraf

- `openssl s_client ... -status` toont een geldig antwoord met een nog niet verlopen `Next Update`.
- Het nginx-foutlogboek bevat geen stapling-waarschuwingen.
- Bij een gelekte key: laat het certificaat intrekken bij de CA en vervang de key, niet alleen het certificaat.
---
id: tls-versies-cipher-suites-testen-openssl
title: TLS-versies en cipher suites van een eigen server testen met openssl
category: security
subcategory: TLS
description: Met openssl s_client en openssl ciphers vaststellen welke TLS-versies en cipher suites een eigen server accepteert, en een nginx-configuratie afstemmen op een bewust beleid.
kind: procedure
platform: Linux, nginx
version: OpenSSL 1.1.1 en 3.x; nginx 1.x
difficulty: gevorderd
tech: [OpenSSL, TLS, nginx]
tags: [tls 1.2, tls 1.3, tls versie testen, cipher suite, ciphers, openssl ciphers, s_client, ssl_protocols, ssl_ciphers, forward secrecy, ecdhe, aes-gcm, chacha20, mozilla ssl config, seclevel, protocol downgrade, weak cipher]
wp: [P2-K2-W1, P2-K2-W2]
related: [tls-certificaten-openssl, tls-handshake-stappen-uitleg, http-https-tls-handshake-alpn-quic, linux-security-https-hsts-server-check, kwetsbaarheden-scannen-nmap, certificaat-ssl-fouten-diagnosepad]
rights: OpenSSL en nginx zijn open source
status: practice
errorcodes: [alert protocol version, handshake failure]
source: Mozilla Server Side TLS | https://wiki.mozilla.org/Security/Server_Side_TLS | official | niet live gecontroleerd (2026-12)
source: OpenSSL documentatie | https://www.openssl.org/docs/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Je wilt weten welke TLS-versies en cipher suites je eigen server accepteert en of dat overeenkomt met je beleid (bijvoorbeeld alleen TLS 1.2 en 1.3). Je test dat vanaf de clientkant met `openssl s_client`.

> [!WAARSCHUWING] Test alleen servers die je zelf beheert of waarvoor je schriftelijke toestemming hebt. Veel verbindingen met afwijkende instellingen kunnen in logboeken van een IDS of WAF als aanval verschijnen.

## Wanneer gebruik je dit?

- Na het wijzigen van `ssl_protocols` of `ssl_ciphers` wil je het effect zien.
- Een auditor of scanner meldt een verouderde TLS-versie en je wilt dat zelf bevestigen.
- Een oude client kan niet meer verbinden en je wilt weten waarom.

## Welke versie en cipher onderhandelen we?

```bash safe
openssl s_client -connect www.voorbeeld.nl:443 -servername www.voorbeeld.nl </dev/null 2>/dev/null | grep -E "Protocol|Cipher"
```

Per versie testen. `-tls1_2` en `-tls1_3` forceren die versie, `-no_tls1_3` sluit 1.3 uit.

```bash safe
openssl s_client -connect www.voorbeeld.nl:443 -servername www.voorbeeld.nl -tls1_2 </dev/null 2>/dev/null | grep -E "Protocol|Cipher"
openssl s_client -connect www.voorbeeld.nl:443 -servername www.voorbeeld.nl -tls1_3 </dev/null 2>/dev/null | grep -E "Protocol|Cipher"
```

Een bewust uitgeschakelde versie hoort een foutmelding op te leveren:

```bash safe
openssl s_client -connect www.voorbeeld.nl:443 -servername www.voorbeeld.nl -tls1_1 </dev/null
```

> [!LET OP] OpenSSL 3 weigert bij standaardinstellingen vaak zelf al TLS 1.0 en 1.1 aan de clientkant (beveiligingsniveau). Een mislukte verbinding betekent dan niet automatisch dat de server de versie weigert. Test met een andere client of verlaag het niveau tijdelijk, bijvoorbeeld met `-cipher 'DEFAULT:@SECLEVEL=0'` (VERIFIEER bij jouw versie).

## Cipher suites bekijken en gericht testen

Welke suites ken je lokale OpenSSL en hoe heten ze:

```bash safe
openssl ciphers -v 'ECDHE+AESGCM'
```

TLS 1.2 met één specifieke suite proberen. Is die niet toegestaan, dan slaagt de handshake niet.

```bash safe
openssl s_client -connect www.voorbeeld.nl:443 -servername www.voorbeeld.nl -tls1_2 -cipher ECDHE-RSA-AES128-GCM-SHA256 </dev/null 2>/dev/null | grep -E "Protocol|Cipher"
```

TLS 1.3 gebruikt een aparte optie:

```bash safe
openssl s_client -connect www.voorbeeld.nl:443 -servername www.voorbeeld.nl -tls1_3 -ciphersuites TLS_AES_256_GCM_SHA384 </dev/null 2>/dev/null | grep -E "Protocol|Cipher"
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-tls1_2`, `-tls1_3` | Forceer die TLS-versie |
| `-no_tls1_3` | Sluit TLS 1.3 uit (bijvoorbeeld om TLS 1.2 te laten onderhandelen) |
| `-cipher` | Suitelijst voor TLS 1.2 en lager |
| `-ciphersuites` | Suitelijst voor TLS 1.3 |
| `-servername` | SNI-naam; zonder SNI krijg je mogelijk een ander certificaat |

## Nginx-beleid instellen

Een gangbare keuze is alleen TLS 1.2 en 1.3. Voor de exacte cipherlijst kun je de aanbevolen configuraties van Mozilla als uitgangspunt nemen in plaats van zelf een lijst te bedenken.

```nginx change
ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers off;
```

```bash change admin
sudo nginx -t && sudo systemctl reload nginx
```

## Verwachte uitvoer

```text output
Protocol  : TLSv1.3
Cipher    : TLS_AES_256_GCM_SHA384
```

De exacte regels verschillen per OpenSSL-versie; kijk naar de versie en suite, niet naar de opmaak.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `alert protocol version` | Server accepteert de geforceerde versie niet | Verwacht bij uitgeschakelde versie; anders `ssl_protocols` controleren |
| `handshake failure` bij een specifieke suite | Suite niet aanwezig in serverlijst of niet passend bij sleuteltype (RSA/ECDSA) | Suitelijst en certificaattype vergelijken |
| Geen verschil tussen versies zichtbaar | Een proxy of CDN vooraan beantwoordt de verbinding | Test de server die je werkelijk beheert |

## Controle achteraf

- TLS 1.2 en 1.3 slagen, ongewenste versies falen (met een client die ze wel kan proberen).
- Een externe scan op je eigen systeem (zoals `nmap --script ssl-enum-ciphers` in het Nmap-artikel) bevestigt het beeld.
- Controleer ook of clients die je werkelijk gebruikt nog kunnen verbinden voordat je beleid aanscherpt.
---
id: nginx-mtls-clientcertificaten-lab
title: Wederzijdse TLS (mTLS) met clientcertificaten op nginx
category: security
subcategory: TLS
description: Een nginx-endpoint alleen toegankelijk maken voor clients met een certificaat van een eigen CA, inclusief het uitgeven van een clientcertificaat en testen met curl.
kind: procedure
platform: Linux, nginx
version: nginx 1.x; OpenSSL 1.1.1 en 3.x
difficulty: gevorderd
tech: [nginx, OpenSSL, TLS]
tags: [mtls, mutual tls, clientcertificaat, client certificate, ssl_verify_client, ssl_client_certificate, tweezijdige authenticatie, client auth, clientauth, api beveiliging, curl --cert, zero trust, service-to-service, 400 no required ssl certificate]
wp: [P2-K2-W1, P2-K2-W2]
related: [openssl-lab-ca-root-servercertificaat, openssl-csr-aanmaken-sleutel-match-controleren, tls-handshake-stappen-uitleg, linux-security-nginx-config-test, pki-certificaten-uitleg, zero-trust-netwerksegmentatie-microsegmentatie]
rights: nginx en OpenSSL zijn open source
status: practice
errorcodes: [400 No required SSL certificate was sent, 496]
source: nginx ngx_http_ssl_module documentatie | https://nginx.org/en/docs/http/ngx_http_ssl_module.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij gewone TLS bewijst alleen de server wie hij is. Bij mTLS moet ook de client een certificaat tonen dat door een vertrouwde CA is uitgegeven. Zo laat je een beheerinterface of API alleen toe voor bekende clients, zonder wachtwoord.

## Wanneer gebruik je dit?

- Een interne API of beheerportal mag alleen door bekende apparaten of services worden benaderd.
- Je wilt service-naar-service-verkeer authenticeren zonder gedeeld geheim.
- Je bouwt een lab om te zien waar certificaatvalidatie in de TLS-handshake plaatsvindt.

## Voorwaarden

Een CA waarmee je clientcertificaten ondertekent, bijvoorbeeld de lab-CA uit het eigen-CA-artikel, en een servercertificaat voor `api.lab.test` dat de client vertrouwt.

## Stap 1: clientcertificaat uitgeven

Het clientcertificaat heeft `extendedKeyUsage = clientAuth` nodig. Voer dit uit in de map van je lab-CA.

```bash change
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out client1.key
openssl req -new -key client1.key -subj "/C=NL/O=Lab/CN=client1" -out client1.csr
cat > client1.ext <<'EOT'
basicConstraints = CA:FALSE
keyUsage = digitalSignature
extendedKeyUsage = clientAuth
EOT
openssl x509 -req -in client1.csr -CA root.crt -CAkey root.key -CAcreateserial -out client1.crt -days 90 -sha256 -extfile client1.ext
```

## Stap 2: nginx instellen

`ssl_client_certificate` bevat de CA waarvan clientcertificaten worden geaccepteerd. Met `ssl_verify_client on` is een geldig clientcertificaat verplicht.

```nginx change
server {
    listen 443 ssl;
    server_name api.lab.test;

    ssl_certificate         /etc/nginx/ssl/api.lab.test.crt;
    ssl_certificate_key     /etc/nginx/ssl/api.lab.test.key;

    ssl_client_certificate  /etc/nginx/ssl/client-ca.crt;
    ssl_verify_client       on;
    ssl_verify_depth        2;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header X-Client-DN $ssl_client_s_dn;
        proxy_set_header X-Client-Verify $ssl_client_verify;
    }
}
```

Controleer en laad:

```bash change admin
sudo nginx -t && sudo systemctl reload nginx
```

## Stap 3: testen

Zonder certificaat hoort de aanvraag te worden geweigerd; met certificaat moet hij slagen.

```bash safe
curl --resolve api.lab.test:443:192.168.56.20 --cacert root.crt https://api.lab.test/
curl --resolve api.lab.test:443:192.168.56.20 --cacert root.crt --cert client1.crt --key client1.key https://api.lab.test/
```

```text output
<html><head><title>400 No required SSL certificate was sent</title></head>
```

## Parameters

| Directive | Betekenis |
| --- | --- |
| `ssl_client_certificate` | CA-bestand voor het valideren van clientcertificaten |
| `ssl_verify_client on` | Clientcertificaat verplicht |
| `ssl_verify_client optional` | Certificaat mag, controle per locatie of applicatie |
| `ssl_verify_depth` | Maximale ketenlengte die wordt gecontroleerd |
| `$ssl_client_s_dn`, `$ssl_client_verify` | Variabelen met de naam en validatieuitkomst van de client |

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `400 No required SSL certificate was sent` | Client stuurde geen certificaat | `--cert` en `--key` meegeven |
| `400 The SSL certificate error` | Certificaat niet door de geconfigureerde CA ondertekend of verlopen | CA en datum controleren |
| Verbinding mislukt met `unknown ca` | Clientcertificaat heeft geen `clientAuth` of ketenprobleem | Extfile en keten controleren |

## Controle achteraf

- Zonder certificaat krijgt de client een 400-fout, met een geldig certificaat de normale respons.
- Het nginx-toegangslogboek toont de client-DN als je `$ssl_client_s_dn` in het logformaat opneemt.
- Beheer de levensduur: gebruik korte geldigheid en plan vernieuwing; een ingetrokken clientcertificaat blokkeert nginx pas als je een CRL configureert (`ssl_crl`).

> [!LET OP] Vertrouwen in de CA is vertrouwen in alle certificaten die zij uitgeeft. Gebruik voor mTLS een aparte CA of intermediate, niet dezelfde CA als voor publieke servercertificaten.
---
id: hmac-berichtauthenticatie-webhook-verificatie
title: HMAC: berichtauthenticatie en webhook-handtekeningen controleren
category: security
subcategory: Cryptografie
description: Uitleg van HMAC en het verschil met een gewone hash en een digitale handtekening, met openssl- en Python-voorbeelden voor het controleren van een webhook-handtekening.
kind: concept
platform: Platformonafhankelijk
version: OpenSSL 1.1.1 en 3.x; Python 3
difficulty: gemiddeld
tech: [OpenSSL, Python, HMAC]
tags: [hmac, message authentication code, mac, sha256, webhook, handtekening controleren, signature verification, shared secret, compare_digest, constant time, replay, timestamp, integriteit, authenticiteit, openssl dgst -hmac]
wp: [P2-K2-W1]
related: [password-hashing-encryptie-symmetrisch-asymmetrisch, linux-checksum-bestandsintegriteit, cryptografische-sleutels-levenscyclus, gelekte-api-sleutel-incidentprocedure, oauth2-oidc-jwt-authenticatie-applicaties]
rights: OpenSSL en Python zijn open source
status: practice
errorcodes: []
source: OpenSSL documentatie | https://www.openssl.org/docs/ | official | niet live gecontroleerd (2026-12)
source: Python documentatie, module hmac | https://docs.python.org/3/library/hmac.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een HMAC is een controlegetal over een bericht, berekend met een gedeelde geheime sleutel. Wie de sleutel kent kan controleren dat het bericht niet is gewijzigd en dat de afzender de sleutel kent.

## Verschil met hash en digitale handtekening

| Techniek | Sleutel | Bewijst | Voorbeeld |
| --- | --- | --- | --- |
| Gewone hash | Geen | Alleen dat de inhoud gelijk is aan wat je verwacht | `sha256sum bestand` |
| HMAC | Gedeeld geheim | Integriteit en dat de afzender het geheim kent | Webhook-handtekening |
| Digitale handtekening | Privé/publiek sleutelpaar | Integriteit en afzender, ook richting derden | `openssl dgst -sign` |

Met HMAC kunnen beide partijen berichten maken die geldig lijken. Een handtekening met een privésleutel bewijst richting derden wie het bericht maakte; HMAC niet.

## Wanneer gebruik je dit?

- Een externe dienst stuurt webhooks en je moet controleren dat ze echt van die dienst komen.
- Je wilt een bericht tussen twee systemen beschermen tegen wijziging zonder certificaten.
- Je moet een bestaande HMAC-handtekening nalopen bij een storing.

## Een HMAC berekenen met openssl

```bash safe
printf '%s' '{"order":1042,"bedrag":"19.95"}' | openssl dgst -sha256 -hmac "labgeheim"
```

```text output
HMAC-SHA256(stdin)= 9c6f...b41e
```

De hexwaarde is een voorbeeld; de voorloop (`HMAC-SHA256(stdin)=`) verschilt per OpenSSL-versie.

> [!WAARSCHUWING] Een geheim op de commandoregel staat in de shellgeschiedenis en is zichtbaar voor andere gebruikers via het procesoverzicht. Gebruik dit alleen met testgeheimen. Laat productiegeheimen binnen een script uit een beveiligd bestand of omgeving komen.

## Veilig vergelijken in Python

Vergelijk handtekeningen met `hmac.compare_digest`, niet met `==`; dat voorkomt dat de vergelijkingstijd informatie lekt.

```python safe
import hashlib
import hmac

geheim = b"labgeheim"
body = b'{"order":1042,"bedrag":"19.95"}'
ontvangen = "9c6f...b41e"  # waarde uit de header van het verzoek

berekend = hmac.new(geheim, body, hashlib.sha256).hexdigest()
print(hmac.compare_digest(berekend, ontvangen))
```

## Webhook-controle in de praktijk

1. Lees de exacte, ongewijzigde body van het verzoek. Herformatteren van JSON verandert de bytes en dus de HMAC.
2. Bereken de HMAC met het gedeelde geheim over precies de bytes die de leverancier beschrijft.
3. Vergelijk met de handtekeningheader in constante tijd.
4. Controleer een tijdstempel (als de leverancier die meestuurt) om replay van oude berichten te beperken.
5. Wijs af bij een verschil, zonder het geheim of de verwachte waarde in de foutmelding te zetten.

> [!INFO] Elke leverancier definieert zelf de headernaam, het hash-algoritme en welke velden in de ondertekende string zitten. Lees hun documentatie; dit artikel beschrijft het algemene patroon.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| HMAC komt nooit overeen | Body is door een framework al geparsed en weer opgebouwd | Ruwe body gebruiken |
| Verschil door regeleinde | Extra newline in de test (`echo` voegt er een toe) | `printf '%s'` gebruiken |
| Hex hoofdletters versus kleine letters | Verkeerd vergeleken | Beide naar kleine letters normaliseren |
| Geheim gelekt in logs | Geheim in commando of foutmelding | Geheim roteren en logging aanpassen |

## Controle achteraf

- Een testbericht met een bewust gewijzigd teken moet worden afgewezen.
- Het geheim staat niet in broncode, ticket of logbestand.
- Er is een rotatieprocedure: de nieuwe en oude sleutel kunnen tijdelijk naast elkaar geaccepteerd worden.
---
id: gpg-sleutelpaar-vertrouwen-intrekcertificaat
title: GPG-sleutelpaar beheren: aanmaken, delen, vertrouwen en intrekken
category: security
subcategory: Cryptografie
description: Een GnuPG-sleutelpaar aanmaken, de publieke sleutel delen, een ontvangen sleutel verifiëren aan de hand van de fingerprint en een intrekcertificaat bewaren.
kind: procedure
platform: Linux, macOS, Windows (GnuPG)
version: GnuPG 2.2 of nieuwer
difficulty: gemiddeld
tech: [GnuPG, OpenPGP]
tags: [gpg, gnupg, openpgp, pgp, sleutelpaar, keypair, fingerprint, publieke sleutel, private sleutel, intrekcertificaat, revocation certificate, web of trust, subkey, ed25519, quick-generate-key, expire, key backup]
wp: [P2-K2-W1]
related: [gpg-bestanden-versleutelen-ondertekenen-verifieren, linux-pakket-signature-verificatie, linux-repository-gpg-key-expiry, cryptografische-sleutels-levenscyclus, password-hashing-encryptie-symmetrisch-asymmetrisch]
rights: GnuPG is vrije software (GPL)
status: practice
errorcodes: []
source: GnuPG documentatie | https://gnupg.org/documentation/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Met een GnuPG-sleutelpaar kun je bestanden en berichten versleutelen en ondertekenen. Dit artikel gaat over het beheer van de sleutels zelf: aanmaken, delen, vertrouwen en intrekken. Het gebruik voor bestanden staat in het vervolgartikel.

## Wanneer gebruik je dit?

- Je moet releasebestanden of back-ups ondertekenen of versleutelen voor een bepaalde ontvanger.
- Je ontvangt een publieke sleutel en wilt zeker zijn dat hij echt van de afzender is.
- Je wilt een sleutel met een vervaldatum en een noodprocedure voor verlies.

## Sleutelpaar aanmaken

Interactief, met vragen over type, lengte en geldigheid:

```bash change
gpg --full-generate-key
```

Niet-interactief met een moderne curve en twee jaar geldigheid. De eerste opdracht maakt een sleutel voor ondertekenen en certificeren, de tweede voegt een subsleutel voor versleutelen toe. Vervang `FINGERPRINT` door de waarde uit de lijst.

```bash change
gpg --quick-generate-key "Anna Jansen <anna@voorbeeld.nl>" ed25519 sign 2y
gpg --list-keys --fingerprint anna@voorbeeld.nl
gpg --quick-add-key FINGERPRINT cv25519 encr 2y
```

> [!INFO] Je kiest een wachtwoordzin voor de private sleutel. Zonder die zin is een gestolen keyring nutteloos voor een dief, maar bij verlies ook voor jou.

## Overzicht en fingerprint

```bash safe
gpg --list-keys
gpg --list-secret-keys --keyid-format long
gpg --fingerprint anna@voorbeeld.nl
```

## Publieke sleutel delen en importeren

```bash change
gpg --armor --export anna@voorbeeld.nl > anna-publiek.asc
gpg --import collega-publiek.asc
```

Deel alleen het publieke bestand. Een bestand met `BEGIN PGP PRIVATE KEY BLOCK` is geheim.

## Een ontvangen sleutel vertrouwen

De fingerprint is de identiteit van een sleutel. Vergelijk hem via een tweede kanaal (telefoon, in persoon) met de waarde die de eigenaar noemt, en onderteken de sleutel pas daarna.

```bash safe
gpg --fingerprint collega@voorbeeld.nl
```

```bash change
gpg --edit-key collega@voorbeeld.nl
```

In het menu gebruik je `sign` (of `lsign` voor een alleen-lokale ondertekening) en daarna `trust` om het vertrouwensniveau te zetten, dan `save`. Zonder dat toont GnuPG bij een verificatie de waarschuwing dat de sleutel niet gecertificeerd is, ook als de handtekening zelf klopt.

## Geldigheid verlengen

```bash change
gpg --quick-set-expire FINGERPRINT 2y
```

## Intrekcertificaat

Een intrekcertificaat laat anderen weten dat een sleutel niet meer gebruikt mag worden, bijvoorbeeld na verlies. Recente GnuPG-versies maken er bij het aanmaken automatisch een in `~/.gnupg/openpgp-revocs.d/`. Je kunt er zelf ook een maken:

```bash change
gpg --gen-revoke anna@voorbeeld.nl > anna-intrekken.asc
```

Bewaar dit bestand offline. Importeren van het certificaat maakt de sleutel onbruikbaar:

```bash danger
gpg --import anna-intrekken.asc
```

## Back-up van de private sleutel

```bash change
gpg --export-secret-keys --armor anna@voorbeeld.nl > anna-prive-backup.asc
```

> [!GEVAAR] Het backupbestand bevat je private sleutel. Bewaar het versleuteld en offline (bijvoorbeeld op een afgesloten medium). Verwijder een sleutelpaar alleen met opzet: `gpg --delete-secret-and-public-key` is niet terug te draaien zonder back-up.

## Parameters

| Opdracht | Doet |
| --- | --- |
| `--quick-generate-key` | Maakt snel een sleutel met een user-ID, algoritme, gebruik en geldigheid |
| `--quick-add-key` | Voegt een subsleutel toe |
| `--armor --export` | Publieke sleutel als tekstbestand |
| `--fingerprint` | Toont de volledige vingerafdruk |
| `--gen-revoke` | Maakt een intrekcertificaat |
| `--quick-set-expire` | Wijzigt de vervaldatum |

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `This key is not certified with a trusted signature` | Sleutel nog niet gesigneerd of vertrouwd | Fingerprint verifiëren en `sign`/`trust` |
| Versleutelen mislukt met `No public key` | Publieke sleutel van ontvanger niet geïmporteerd | Eerst `gpg --import` |
| Sleutel verlopen | Vervaldatum bereikt | `--quick-set-expire`, publieke sleutel opnieuw delen |
| Wachtwoordzin kwijt, geen intrekcertificaat | Geen noodprocedure | Nieuw sleutelpaar maken en dit via een betrouwbaar kanaal aankondigen |

## Controle achteraf

- `gpg --list-keys` toont de sleutel met de verwachte vervaldatum.
- Het intrekcertificaat en de private back-up staan offline en afgescheiden van elkaar.
- Je collega's hebben de fingerprint via een tweede kanaal bevestigd.
---
id: gpg-bestanden-versleutelen-ondertekenen-verifieren
title: Bestanden versleutelen, ondertekenen en verifiëren met gpg
category: security
subcategory: Cryptografie
description: Bestanden met gpg voor een ontvanger of met een wachtwoordzin versleutelen, losse handtekeningen maken, handtekeningen van downloads controleren en de uitkomst correct lezen.
kind: command
platform: Linux, macOS, Windows (GnuPG)
version: GnuPG 2.2 of nieuwer
difficulty: gemiddeld
tech: [GnuPG, OpenPGP, Bash]
tags: [gpg, encrypt, decrypt, sign, verify, detach-sign, clearsign, symmetric, armor, good signature, bad signature, versleutelen, ondertekenen, download verifieren, release signature, asc, sig]
wp: [P2-K2-W1]
related: [gpg-sleutelpaar-vertrouwen-intrekcertificaat, linux-pakket-signature-verificatie, softwarepakket-herkomst-integriteit-controleren, linux-checksum-bestandsintegriteit, password-hashing-encryptie-symmetrisch-asymmetrisch]
rights: GnuPG is vrije software (GPL)
status: practice
errorcodes: [BAD signature, No public key]
source: GnuPG documentatie | https://gnupg.org/documentation/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Met `gpg` versleutel je een bestand voor een bepaalde ontvanger of met een wachtwoordzin, maak je handtekeningen en controleer je handtekeningen van anderen, bijvoorbeeld bij een gedownload releasebestand.

## Wanneer gebruik je dit?

- Je stuurt een gevoelig bestand naar een collega die al een publieke sleutel heeft gedeeld.
- Je bewaart een bestand versleuteld met alleen een wachtwoordzin.
- Je controleert of een download echt door de uitgever is ondertekend.

## Versleutelen en ontsleutelen

Voor een ontvanger (publieke sleutel). Zonder `--armor` is het resultaat binair (`.gpg`), met `--armor` tekst (`.asc`).

```bash change
gpg --encrypt --recipient collega@voorbeeld.nl rapport.pdf
gpg --armor --encrypt --recipient collega@voorbeeld.nl rapport.pdf
```

Alleen de ontvanger met de bijbehorende private sleutel kan ontsleutelen:

```bash change
gpg --output rapport.pdf --decrypt rapport.pdf.gpg
```

Symmetrisch met alleen een wachtwoordzin, zonder sleutelpaar:

```bash change
gpg --symmetric --cipher-algo AES256 geheim.txt
```

> [!LET OP] Wil je zelf ook kunnen ontsleutelen wat je voor een collega maakt, voeg dan je eigen sleutel als extra ontvanger toe (`--recipient jouw@voorbeeld.nl`). Anders kun je het bestand zelf niet meer openen.

## Ondertekenen

Een losse (detached) handtekening laat het bestand ongewijzigd en maakt `bestand.asc`.

```bash change
gpg --armor --detach-sign release-1.4.tar.gz
```

Een bericht met leesbare handtekening eromheen:

```bash change
gpg --clearsign mededeling.txt
```

## Handtekening controleren

Bij een losse handtekening geef je eerst het handtekeningbestand, dan het gegevensbestand:

```bash safe
gpg --verify release-1.4.tar.gz.asc release-1.4.tar.gz
```

```text output
gpg: Signature made ma 01 dec 2026 10:15:02 CET
gpg:                using EDDSA key 3A1F...C9D2
gpg: Good signature from "Anna Jansen <anna@voorbeeld.nl>" [unknown]
gpg: WARNING: This key is not certified with a trusted signature!
gpg:          There is no indication that the signature belongs to the owner.
```

De voorbeelduitvoer is verzonnen en ingekort. Let op het verschil: `Good signature` betekent dat de bestandsinhoud klopt bij de sleutel; de waarschuwing zegt dat jij die sleutel nog niet aan een persoon hebt gekoppeld.

## Een download verifiëren

1. Haal de publieke sleutel van de uitgever op via een betrouwbaar kanaal en controleer de fingerprint met de waarde op hun officiële site.
2. Importeer de sleutel: `gpg --import uitgever.asc`.
3. Controleer de handtekening met `gpg --verify`.
4. Gebruik het bestand pas als de uitkomst `Good signature` is voor de verwachte sleutel.

## Parameters

| Optie | Betekenis |
| --- | --- |
| `--encrypt --recipient` | Versleutelen voor een publieke sleutel |
| `--decrypt` | Ontsleutelen (vraagt de wachtwoordzin) |
| `--symmetric` | Versleutelen met een wachtwoordzin |
| `--detach-sign` | Losse handtekening in een apart bestand |
| `--clearsign` | Tekstbericht met ingebouwde leesbare handtekening |
| `--verify` | Handtekening controleren |
| `--armor` (`-a`) | Uitvoer als ASCII-tekst |
| `--output` (`-o`) | Uitvoerbestand |

## Veelvoorkomende fouten

| Melding | Oorzaak | Oplossing |
| --- | --- | --- |
| `BAD signature` | Bestand of handtekening is gewijzigd of onvolledig gedownload | Opnieuw downloaden; niet gebruiken |
| `Can't check signature: No public key` | Publieke sleutel van de ondertekenaar ontbreekt | Sleutel importeren en fingerprint verifiëren |
| `encryption failed: No public key` | Ontvanger onbekend in je keyring | Eerst de publieke sleutel importeren |
| `decryption failed: No secret key` | Bestand was voor een andere sleutel versleuteld | Controleer voor wie het is gemaakt |
| Sleutel verlopen | De ondertekenaar heeft zijn sleutel niet verlengd | Nieuwe publieke sleutel opvragen |

## Controle achteraf

- Na versleutelen: ontsleutel een kopie en vergelijk de inhoud (`sha256sum`).
- Na ondertekenen: voer `gpg --verify` zelf uit op de handtekening.
- Verwijder het onversleutelde origineel alleen als je het versleutelde bestand en de ontsleutelsleutel hebt getest.

> [!WAARSCHUWING] Versleuteling beschermt alleen de inhoud van het bestand. De bestandsnaam, de grootte en wie wat naar wie stuurt kunnen nog zichtbaar zijn. Een ondertekening zegt niets over de juistheid van de inhoud, alleen dat de ondertekenaar met die sleutel het bestand heeft vastgelegd.
---
id: linux-etc-shadow-hashformaten-lezen
title: Wachtwoordhashes in /etc/shadow herkennen: prefixen, status en algoritme
category: security
subcategory: Linux-hardening
description: Het formaat van /etc/shadow lezen, de hash-prefixen ($1$, $5$, $6$, $y$, $2b$) herkennen, accountstatus controleren zonder hashes te tonen en het standaardalgoritme van het systeem vaststellen.
kind: reference
platform: Linux
version: Debian 11+, Ubuntu 22.04+, RHEL-familie; standaardalgoritme verschilt per distributie
difficulty: gemiddeld
tech: [Linux, PAM, shadow]
tags: [etc shadow, hash prefix, yescrypt, sha512crypt, bcrypt, md5crypt, passwd -S, locked account, ENCRYPT_METHOD, login.defs, wachtwoordhash, salt, shadow file, account vergrendeld, no password]
wp: [P2-K2-W1, P2-K2-W2]
related: [password-hashing-encryptie-symmetrisch-asymmetrisch, linux-pam-authenticatie-faillock-wachtwoordbeleid, linux-gebruikers-groepen-sudo, linux-security-credential-file-permissions, wachtwoordrichtlijnen-nist-wachtwoordmanager]
rights: Geen bijzondere licentie; leesrechten op /etc/shadow zijn beperkt tot root
status: practice
errorcodes: []
source: shadow(5) man-pagina (Linux man-pages) | https://man7.org/linux/man-pages/man5/shadow.5.html | official | niet live gecontroleerd (2026-12)
source: crypt(5) man-pagina (Linux man-pages) | https://man7.org/linux/man-pages/man5/crypt.5.html | official | niet live gecontroleerd (2026-12)
---
## Doel

In `/etc/shadow` staan de wachtwoordhashes van lokale accounts. Voor een audit wil je weten welk algoritme gebruikt is, welke accounts vergrendeld zijn en welke zonder wachtwoord staan, zonder de hashes zelf in een rapport of ticket te zetten.

## Veldindeling

Elke regel heeft negen velden, gescheiden door een dubbele punt:

`naam:hash:laatste wijziging:min:max:waarschuwing:inactief:vervalt:gereserveerd`

De eerste twee velden zijn voor dit artikel het belangrijkst: de gebruikersnaam en de hash.

## Prefixen van de hash

| Begin van het hashveld | Betekenis |
| --- | --- |
| `$y$` | yescrypt, moderne standaard op onder meer Debian 11+ en Ubuntu 22.04+ |
| `$6$` | SHA-512-crypt, lange tijd de standaard op veel distributies |
| `$5$` | SHA-256-crypt |
| `$2a$`, `$2b$`, `$2y$` | bcrypt |
| `$1$` | MD5-crypt, verouderd en zwak; accounts hiermee verdienen aandacht |
| `!` gevolgd door een hash | Account vergrendeld (de hash blijft bewaard achter het uitroepteken) |
| `*` | Geen wachtwoordlogin mogelijk (typisch systeemaccounts) |
| leeg veld | Geen wachtwoord vereist, een ernstig risico |

Een volledige hash heeft het formaat `$id$parameters$salt$hash`. De salt maakt dat twee gebruikers met hetzelfde wachtwoord toch verschillende hashes hebben.

## Zonder hashes tonen: alleen prefix en status

Toon per account alleen de eerste vier tekens van het hashveld. Dat is genoeg om het algoritme te herkennen en lekt geen volledige hash.

```bash safe admin
sudo awk -F: '{print $1, substr($2,1,4)}' /etc/shadow
```

```text output
root $y$j
daemon *
alice $y$j
bob $6$x
```

De voorbeelduitvoer is fictief. Hier gebruikt `alice` yescrypt en `bob` SHA-512-crypt.

Status van een account zonder de hash te lezen:

```bash safe admin
sudo passwd -S alice
```

Het tweede veld is `P` (bruikbaar wachtwoord), `L` (vergrendeld) of `NP` (geen wachtwoord).

Zoek accounts met een leeg wachtwoordveld, dat je meteen moet oplossen:

```bash safe admin
sudo awk -F: '($2 == "") {print $1}' /etc/shadow
```

## Het algoritme voor nieuwe wachtwoorden

Het standaardalgoritme staat in `/etc/login.defs`, en PAM kan het overschrijven (bijvoorbeeld in `/etc/pam.d/common-password` op Debian):

```bash safe
grep -E '^ENCRYPT_METHOD' /etc/login.defs
grep -E 'pam_unix' /etc/pam.d/common-password
```

> [!INFO] Een wijziging van het algoritme raakt alleen wachtwoorden die daarna worden gezet. Bestaande hashes met een ouder algoritme blijven staan tot de gebruiker zijn wachtwoord wijzigt.

## Account vergrendelen of ontgrendelen

```bash change admin
sudo passwd -l bob
sudo passwd -u bob
```

`-l` zet een `!` voor de hash; dat blokkeert wachtwoordlogin, maar SSH met sleutel of andere methoden kunnen nog werken. Voor een volledige blokkade combineer je dit met een verlopen account (`chage -E 0`) of een andere gecontroleerde procedure.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `Permission denied` bij het lezen | Het bestand is alleen leesbaar voor root en de groep shadow | `sudo` gebruiken |
| Hashes in een ticket geplakt | Volledige regels gedeeld | Alleen prefix en status delen; hash als gelekt beschouwen en wachtwoord wijzigen |
| `passwd -l` en toch inloggen mogelijk | Login via SSH-sleutel | Sleutels en andere methoden apart controleren |
| `$1$` aangetroffen | Oud account of migratie | Gebruiker laten wijzigen; nieuw algoritme borgen |

## Controle achteraf

- Geen account heeft een leeg hashveld.
- Alle menselijke accounts gebruiken het beleid-algoritme (`$y$` of `$6$`), geen `$1$`.
- Rechten van het bestand zijn streng: `ls -l /etc/shadow` toont geen schrijf- of leesrechten voor `other`.

> [!GEVAAR] Kopieer `/etc/shadow` nooit naar een gedeelde plek of ticket. Wie de hashes heeft kan offline wachtwoorden raden. Gebruik dit artikel alleen om je eigen systemen te controleren.
---
id: firewall-regelontwerp-default-deny-review
title: Firewallregels ontwerpen en reviewen: default deny, volgorde en schaduwregels
category: security
subcategory: Firewalls
description: Vendor-neutrale ontwerpprincipes voor een firewallregelset (default deny, stateful, minimale scope, volgorde), met een nftables-voorbeeld en een reviewchecklist om schaduwregels en te brede regels op te sporen.
kind: concept
platform: Platformonafhankelijk, nftables-voorbeeld voor Linux
version: nftables 0.9 of nieuwer
difficulty: gevorderd
tech: [nftables, Firewall]
tags: [firewall regels, regelontwerp, default deny, implicit deny, stateful, established related, schaduwregel, shadowed rule, any any, regelvolgorde, rule review, least privilege netwerk, firewall review, nft -c, lockout, inbound outbound, egress filtering]
wp: [P2-K2-W1, P2-K2-W2]
related: [firewall-zones-dmz-stateful-nat, linux-nftables-iptables-basis, linux-ufw-firewall, linux-ops-firewall-exception-request, netwerksegmentatie-ontwerp-vlans-zones, zero-trust-netwerksegmentatie-microsegmentatie, linux-firewall-packet-drop-trace]
rights: nftables is open source (GPL)
status: practice
errorcodes: []
source: nftables wiki | https://wiki.nftables.org/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een firewall is zo goed als zijn regelset. Dit artikel beschrijft hoe je een regelset ontwerpt die weinig toestaat, begrijpelijk blijft en te reviewen is, en hoe je bestaande regels op fouten controleert. De principes gelden voor iptables, nftables, ufw, firewalld, Windows Firewall en netwerkfirewalls.

## Wanneer gebruik je dit?

- Je bouwt een nieuwe hostfirewall of netwerkfirewall en wilt een duidelijke basis.
- Je beoordeelt een bestaande regelset bij een audit of na een incident.
- Je krijgt een verzoek voor een extra uitzondering en wilt weten waar die in de set past.

## Ontwerpprincipes

| Principe | Wat het inhoudt |
| --- | --- |
| Default deny | Alles wat niet expliciet is toegestaan, wordt geblokkeerd (policy drop of laatste regel deny) |
| Stateful | Antwoordverkeer van toegestane verbindingen mag automatisch terug; je schrijft geen aparte regel voor antwoorden |
| Minimale scope | Regels noemen een bron, bestemming en poort, geen `any` waar het smaller kan |
| Beheer eerst beperken | SSH en andere beheerpoorten alleen vanaf het beheernetwerk |
| Egress controleren | Ook uitgaand verkeer waar mogelijk beperken, vooral voor servers |
| Elke regel heeft een eigenaar | Een reden, een aanvrager en een evaluatiedatum staan in commentaar of een register |
| Eenvoudig houden | Meer regels betekent meer fouten; groepeer met sets of objectgroepen |

## Een minimale hostregelset in nftables

Bewust klein, als uitgangspunt. Schrijf hem in een bestand, controleer hem en laad hem pas daarna.

```bash change admin
sudo tee /etc/nftables-voorbeeld.conf >/dev/null <<'EOT'
table inet filter {
    chain input {
        type filter hook input priority 0; policy drop;
        ct state established,related accept
        ct state invalid drop
        iifname "lo" accept
        ip protocol icmp icmp type echo-request limit rate 5/second accept
        ip6 nexthdr icmpv6 accept
        tcp dport 22 ip saddr 192.168.56.0/24 accept
        tcp dport { 80, 443 } accept
    }
}
EOT
```

Syntaxcontrole zonder te laden (de optie `-c` voert de regels niet uit):

```bash safe admin
sudo nft -c -f /etc/nftables-voorbeeld.conf
```

> [!GEVAAR] Op een externe machine kan een verkeerde regelset je buitensluiten. Test via een console of hypervisorsessie, of plan een automatische terugdraaiactie (bijvoorbeeld een `at`-taak die de oude regels terugzet) voordat je een nieuwe regelset laadt.

```bash change admin
sudo nft -f /etc/nftables-voorbeeld.conf
```

Houd rekening met IPv6: neighbor discovery loopt over ICMPv6, dus blokkeer die niet blind. Laad je dit op een systeem met bestaande nftables-configuratie, controleer dan eerst met `sudo nft list ruleset` wat je overschrijft of aanvult.

## Reviewchecklist voor een bestaande regelset

| Vraag | Waarom |
| --- | --- |
| Is de standaardactie drop of deny? | Zonder default deny is elke vergeten poort open |
| Bevat een regel `any` als bron en een beheerpoort? | Beheer hoort bij een bekende bron |
| Staat een brede regel boven een specifiekere? | De specifieke regel wordt nooit bereikt (schaduwregel) |
| Zijn er regels zonder teller of hits? | Dode regels kunnen weg; teller en logging laten dat zien |
| Zijn er tijdelijke regels zonder einddatum? | Tijdelijke uitzonderingen worden permanent |
| Wordt uitgaand verkeer helemaal niet gefilterd? | Malware kan vrij naar buiten verbinden |
| Zijn invalid-pakketten geblokkeerd? | Voorkomt vreemd gedrag en sommige scans |
| Is er een back-up en versiebeheer van de regelset? | Terugdraaien en wijzigingen herleiden |

## Voorbeeld: een schaduwregel vinden

Gegeven deze firewallregels op volgorde (bij een firewall die van boven naar beneden de eerste match toepast):

```text output
1. allow tcp  any            -> web01:443
2. allow tcp  192.168.10.0/24 -> any:22
3. deny  tcp  192.168.99.0/24 -> web01:443
4. deny  any  any             -> any
```

Regel 3 doet niets: verkeer van `192.168.99.0/24` naar `web01:443` is al door regel 1 toegestaan. Wilde de beheerder dit netwerk blokkeren, dan moet regel 3 boven regel 1. Regel 2 staat SSH naar elke bestemming toe en is vermoedelijk te breed; versmal hem tot de beheerservers.

> [!INFO] Of de eerste match beslist of de laatste, hangt af van het product. iptables en de meeste netwerkfirewalls gebruiken de eerste match; sommige systemen gebruiken andere logica. Lees de handleiding van je product.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Sessie valt weg na laden regels | Regel voor `established,related` ontbreekt of SSH niet toegestaan | Basisregels eerst, test vanaf console |
| Regel lijkt niet te werken | Schaduwregel of verkeerde chain/hook | Tellers bekijken, volgorde controleren |
| IPv6-verkeer werkt niet | ICMPv6 geblokkeerd | ICMPv6 selectief toestaan |
| Ruleset na reboot weg | Alleen runtime geladen | Opslaan in de persistente configuratie van de distributie |

## Controle achteraf

- `sudo nft list ruleset` toont de bedoelde regels en een drop-policy.
- Een poortscan vanaf een niet-beheernetwerk (eigen lab, met toestemming) toont alleen de bewust geopende poorten.
- De wijziging en de reden zijn vastgelegd in je changeproces.
---
id: suricata-ids-basis-lab-regels-eve-log
title: Suricata als IDS opzetten in een lab: regels, eve.json en een eigen testregel
category: security
subcategory: Netwerkmonitoring
description: Suricata op een Linux-labmachine controleren, regels bijwerken met suricata-update, een eigen testregel schrijven en alerts lezen in fast.log en eve.json.
kind: procedure
platform: Linux (Debian/Ubuntu-familie)
version: Suricata 6 en 7; paden verschillen per distributie
difficulty: gevorderd
tech: [Suricata, IDS, Linux, jq]
tags: [suricata, ids, ips, intrusion detection, snort, regels, rules, eve.json, fast.log, suricata-update, emerging threats, sid, alert, signature, netwerkmonitoring, home_net, nfqueue, af-packet, false positive]
wp: [P2-K2-W1, P2-K2-W2]
related: [ngfw-ids-ips-tls-inspectie-concept, wireshark-incidentanalyse-eigen-netwerk, logbeheer-siem-concept, monitoring-alerts-ontwerpen-ruis, honeypot-canary-concept, linux-tcpdump-capture-beperken]
rights: Suricata is open source (GPL)
status: unverified
errorcodes: []
source: Suricata documentatie | https://docs.suricata.io/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een IDS (intrusion detection system) bekijkt netwerkverkeer en meldt wat overeenkomt met een regel, zoals een bekend aanvalspatroon. Met Suricata leer je de onderdelen kennen: interface, regelbronnen, eigen regels en logging.

> [!WAARSCHUWING] Monitor alleen verkeer van netwerken die je zelf beheert, en stem af met privacy en beleid: een IDS ziet veel metadata en soms inhoud. Test aanvalspatronen alleen in een lab.

> [!VERIFIEER] Bestandspaden (regelmap, `suricata.yaml`) en servicegedrag verschillen per distributie en versie. Controleer ze op je eigen systeem.

## Wanneer gebruik je dit?

- Je wilt in een lab zien hoe detectie op netwerkniveau werkt.
- Je wilt een eigen detectieregel schrijven en testen.
- Je onderzoekt een alert en wilt weten waar de details staan.

## Controle van de installatie

```bash safe
suricata --build-info | head -n 5
sudo suricata -T -c /etc/suricata/suricata.yaml -v
```

`-T` test de configuratie en de regels zonder te starten.

## Interface en netwerken instellen

In `/etc/suricata/suricata.yaml`:

- `vars: address-groups: HOME_NET` bevat het netwerk dat je beschermt, bijvoorbeeld `"[192.168.56.0/24]"`.
- Onder `af-packet:` staat `interface:` met de netwerkkaart die verkeer ziet, bijvoorbeeld `eth0`.

> [!INFO] Een IDS ziet alleen verkeer dat langs de interface komt. In een geswitcht netwerk heb je een SPAN-/mirrorpoort of een tap nodig.

## Regels bijwerken

`suricata-update` haalt regelsets op (standaard de gratis Emerging Threats Open-set) en schrijft ze naar de regelmap van Suricata.

```bash change admin
sudo suricata-update
sudo systemctl restart suricata
```

## Een eigen testregel schrijven

Voeg in je lokale regelbestand (vaak `local.rules`, genoemd onder `rule-files:` in de configuratie) toe:

```text
alert http any any -> $HOME_NET any (msg:"LAB test: user-agent labscanner"; http.user_agent; content:"labscanner"; sid:1000001; rev:1;)
```

| Onderdeel | Betekenis |
| --- | --- |
| `alert http any any -> $HOME_NET any` | Actie, protocol, bron en bestemming (richting) |
| `msg` | Tekst in het alert |
| `http.user_agent; content:` | Zoek de tekenreeks in het HTTP User-Agent-veld |
| `sid` | Uniek regelnummer; kies voor eigen regels een hoog bereik (bijvoorbeeld vanaf 1000000) |
| `rev` | Versienummer van de regel |

Test de regels en laad ze opnieuw:

```bash change admin
sudo suricata -T -c /etc/suricata/suricata.yaml -v
sudo systemctl restart suricata
```

## Het alert opwekken en lezen

Vanaf een andere labmachine naar een webserver in `HOME_NET`:

```bash safe
curl -A labscanner http://192.168.56.20/
```

Lees daarna de logs op de IDS:

```bash safe admin
sudo tail -n 5 /var/log/suricata/fast.log
sudo jq -c 'select(.event_type=="alert") | {tijd: .timestamp, regel: .alert.signature, bron: .src_ip, doel: .dest_ip}' /var/log/suricata/eve.json | tail -n 5
```

```text output
{"tijd":"2026-12-02T10:15:03.412345+0100","regel":"LAB test: user-agent labscanner","bron":"192.168.56.31","doel":"192.168.56.20"}
```

De uitvoer is een voorbeeld met verzonnen adressen. `fast.log` is één regel per alert, `eve.json` bevat alle gebeurtenissen (alerts, DNS, HTTP, TLS) als JSON en is geschikt voor een SIEM.

## Tuning

- Een regel die vaak onterecht afgaat (false positive) schakel je niet blind uit: noteer waarom, welke bron en wie dit goedkeurt.
- `suricata-update` kan met een `disable.conf` regels bij sid of patroon uitschakelen (VERIFIEER het pad en de syntax in de documentatie van jouw versie).
- Pas `HOME_NET` aan zodat intern en extern verkeer goed wordt onderscheiden.

## IDS of IPS?

Een IDS meldt alleen. Een IPS grijpt in en blokkeert verkeer, bijvoorbeeld via een inline opstelling (NFQUEUE of af-packet in IPS-modus). Een foute regel kan dan legitiem verkeer blokkeren; begin altijd als IDS.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Geen alerts | Verkeerde interface of geen mirror van verkeer | Interface en SPAN-poort controleren |
| Config test faalt | Syntaxfout in de regel (ontbrekende `;`) | `suricata -T` en de foutregel lezen |
| Veel ruis | Regels voor andere omgeving actief | Regelset beperken, HOME_NET controleren |
| Hoge CPU | Te veel verkeer of regels | Regelset en threads aanpassen; hardware bekijken |

## Controle achteraf

- `suricata -T` meldt geen fouten en de service draait (`systemctl status suricata`).
- De testregel geeft precies één alert per `curl`-aanroep.
- Logbestanden worden geroteerd en naar een centrale plek gestuurd, niet alleen lokaal bewaard.
---
id: dns-filtering-sinkhole-unbound-rpz
title: DNS-filtering met een sinkhole: Unbound local-zone en RPZ-concept
category: security
subcategory: DNS-beveiliging
description: Kwaadaardige of ongewenste domeinen blokkeren op een eigen resolver met Unbound (always_nxdomain, always_null) en het RPZ-concept van BIND, inclusief controle met dig en de beperkingen van DoH.
kind: procedure
platform: Linux (Unbound), BIND (RPZ-concept)
version: Unbound 1.9+; BIND 9
difficulty: gevorderd
tech: [Unbound, BIND, DNS, dig]
tags: [dns sinkhole, dns filtering, rpz, response policy zone, unbound, local-zone, always_nxdomain, always_null, blocklist, malware domeinen, nxdomain, 0.0.0.0, dig, doh omzeilen, dns blokkeren, unbound-checkconf]
wp: [P2-K2-W1, P2-K2-W2]
related: [dns-over-https-doh-dot-beheer, dnssec-validatie-storing-diagnose, linux-dnssec-validation-client, phishing-url-ontleden-veilig, ioc-concept-verzamelen-delen, linux-fail2ban-ssh-bescherming]
rights: Unbound en BIND zijn open source
status: unverified
errorcodes: [NXDOMAIN]
source: Unbound documentatie | https://unbound.docs.nlnetlabs.nl/ | official | niet live gecontroleerd (2026-12)
source: BIND 9 Administrator Reference Manual | https://bind9.readthedocs.io/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een DNS-sinkhole beantwoordt vragen naar bekende kwaadaardige of ongewenste domeinen met een neutraal of bewust ongeldig antwoord. Een geïnfecteerde machine of een phishinglink bereikt het doel dan niet. Het is een goedkope laag in je verdediging, naast mailfilters en endpointbescherming.

> [!VERIFIEER] Opties en minimale versies van Unbound (bijvoorbeeld `always_null`) en BIND-syntaxis verschillen per versie. Controleer ze in de documentatie van jouw versie en test in een lab.

## Wanneer gebruik je dit?

- Je wilt kwaadaardige domeinen uit een dreigingslijst of IOC-feed op een eigen resolver blokkeren.
- Een phishingdomein is gemeld en je wilt het meteen voor alle clients blokkeren.
- Je wilt zien welke clients vragen naar geblokkeerde domeinen (een signaal van besmetting).

## Methode 1: Unbound met local-zone

In het configuratiebestand (bijvoorbeeld `/etc/unbound/unbound.conf.d/sinkhole.conf`):

```text
server:
    local-zone: "phish.voorbeeld.test." always_nxdomain
    local-zone: "tracker.voorbeeld.test." always_null
```

| Zonetype | Antwoord aan de client |
| --- | --- |
| `always_nxdomain` | Het domein bestaat niet (NXDOMAIN) |
| `always_null` | Adres `0.0.0.0` (en `::` voor IPv6) |
| `refuse` | Weigert de vraag (REFUSED) |
| `redirect` | Alle namen in de zone krijgen hetzelfde `local-data`-antwoord |

Een lijst domeinen omzetten naar regels:

```bash change admin
sudo sh -c 'awk "{print \"local-zone: \\\"\"\$1\".\\\" always_nxdomain\"}" /root/domeinen.txt > /etc/unbound/blocklist.conf'
```

Daarna in de serverconfiguratie `include: "/etc/unbound/blocklist.conf"` toevoegen binnen het `server:`-blok. Controleer en laad:

```bash safe admin
sudo unbound-checkconf
```

```bash change admin
sudo systemctl reload unbound
```

## Methode 2: RPZ in BIND (concept)

Een Response Policy Zone is een gewone DNS-zone met beleid. Elk record in de RPZ bepaalt wat er met een naam gebeurt. De RPZ kan van een leverancier of dreigingsfeed komen en via zone transfer bijgewerkt worden.

```text
options {
    response-policy { zone "rpz.lab.test"; };
};
zone "rpz.lab.test" {
    type primary;
    file "/etc/bind/db.rpz.lab.test";
};
```

In het zonebestand betekent `CNAME .` dat het antwoord NXDOMAIN wordt. Controleer de exacte syntaxis in de BIND-handleiding van jouw versie.

## Controle met dig

```bash safe
dig @192.168.56.2 phish.voorbeeld.test A
```

```text output
;; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 41233
```

Bij `always_null` verwacht je `status: NOERROR` met antwoord `0.0.0.0`. Een niet-geblokkeerd domein moet nog gewoon oplossen.

## Beperkingen

| Beperking | Toelichting |
| --- | --- |
| Clients met eigen DoH/DoT | Ze omzeilen je resolver; blokkeer of stuur uitgaand 53/853 en bekende DoH-resolvers via beleid |
| Directe IP-verbindingen | Malware die een IP-adres gebruikt, wordt niet geraakt |
| Valse positieven | Een te brede lijst blokkeert legitieme diensten; houd een uitzonderingsproces aan |
| Subdomeinen | `local-zone` met een domeinnaam geldt ook voor subdomeinen in de zone; test of dit gewenst is |

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Domein wordt niet geblokkeerd | Client gebruikt een andere resolver of cache | Clientresolver controleren, cache legen |
| `unbound-checkconf` meldt fout | Aanhalingstekens of ontbrekende punt na domein | Syntax in blocklist controleren |
| Veel clients klagen over een site | Lijst bevat een legitiem domein | Domein uitzonderen en lijstbron beoordelen |

## Controle achteraf

- Logging toont welke clients geblokkeerde namen opvragen (schakel query-logging alleen in met oog op privacy en beleid).
- Een geblokkeerd domein geeft het verwachte antwoord, een normaal domein niet.
- De blocklist heeft een eigenaar, een bron en een updateritme.
---
id: openvpn-server-hardening-tls-crypt-ciphers
title: OpenVPN-server verharden: tls-crypt, TLS-versie, ciphers en certificaatcontrole
category: security
subcategory: VPN-beveiliging
description: Een OpenVPN-configuratie verharden met tls-crypt, een minimale TLS-versie, expliciete datakanaalciphers, certificaatverificatie in beide richtingen, rechten verlagen en een CRL, met controles in het logboek.
kind: reference
platform: Linux, OpenVPN 2.5 of nieuwer
version: OpenVPN 2.5/2.6; optienamen verschillen in 2.4
difficulty: gevorderd
tech: [OpenVPN, TLS, Linux]
tags: [openvpn, vpn hardening, tls-crypt, tls-auth, tls-version-min, data-ciphers, remote-cert-tls, verify-x509-name, crl-verify, redirect-gateway, vpn beveiligen, aes-256-gcm, privilege drop, server.conf, client.conf]
wp: [P2-K2-W1, P2-K2-W2]
related: [wireguard-openvpn-ipsec-vergelijking, linux-openvpn-unit-log-diagnose, linux-openvpn-route-push-verify, openssl-lab-ca-root-servercertificaat, linux-wireguard-key-rotation-checklist, zero-trust-netwerksegmentatie-microsegmentatie]
rights: OpenVPN Community Edition is open source (GPL)
status: unverified
errorcodes: []
source: OpenVPN Community Resources | https://openvpn.net/community-resources/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een VPN-server staat per definitie aan het internet en is een aantrekkelijk doel. Met een paar opties verklein je het aanvalsoppervlak en dwing je moderne cryptografie en wederzijdse controle af. Dit artikel beschrijft een checklist per optie en hoe je het effect controleert.

> [!VERIFIEER] Optienamen en standaardwaarden hangen af van de OpenVPN-versie (2.4, 2.5, 2.6 en nieuwer). Lees de handleiding van de geïnstalleerde versie en test in een lab voordat je een productieserver wijzigt.

## Wanneer gebruik je dit?

- Je beheert een OpenVPN-server en wilt de basis verbeteren.
- Een audit of scan wijst op zwakke versies of ciphers.
- Je migreert van een oude configuratie (`cipher BF-CBC`, `tls-auth`) naar een moderne.

## Hardening per onderdeel

| Optie | Doel |
| --- | --- |
| `tls-crypt <sleutelbestand>` | Versleutelt en authenticeert het controlekanaal met een voorgedeelde sleutel; verbergt de handshake en wijst pakketten zonder sleutel direct af |
| `tls-version-min 1.2` | Weigert oudere TLS-versies |
| `data-ciphers AES-256-GCM:AES-128-GCM` | Beperkt de toegestane datakanaalalgoritmen tot moderne AEAD-ciphers |
| `remote-cert-tls client` (server) | Eist dat het clientcertificaat het juiste gebruik heeft |
| `remote-cert-tls server` (client) | Controleert dat de server een servercertificaat toont |
| `verify-x509-name vpn.voorbeeld.nl name` (client) | Controleert de naam van het servercertificaat |
| `crl-verify <crl.pem>` | Weigert ingetrokken clientcertificaten |
| `user` en `group` | Laat het proces na het opstarten met lagere rechten draaien |
| `persist-key`, `persist-tun` | Nodig om na het verlagen van rechten bij een herstart door te werken |

## Sleutel voor tls-crypt maken

In OpenVPN 2.5 en nieuwer:

```bash change admin
sudo openvpn --genkey tls-crypt /etc/openvpn/server/tls-crypt.key
sudo chmod 600 /etc/openvpn/server/tls-crypt.key
```

In OpenVPN 2.4 was dit `openvpn --genkey --secret bestand` met `tls-auth`; gebruik de syntax die je versie ondersteunt.

## Voorbeeld van een geharde serverconfiguratie (fragment)

```text
proto udp
port 1194
tls-crypt /etc/openvpn/server/tls-crypt.key
tls-version-min 1.2
data-ciphers AES-256-GCM:AES-128-GCM
remote-cert-tls client
crl-verify /etc/openvpn/server/crl.pem
user nobody
group nogroup
persist-key
persist-tun
```

En in het clientbestand:

```text
tls-crypt tls-crypt.key
remote-cert-tls server
verify-x509-name vpn.voorbeeld.nl name
```

> [!LET OP] Elke client heeft dezelfde `tls-crypt`-sleutel nodig. Verspreid hem veilig, net als een privésleutel. Zet je `tls-crypt` aan op een bestaande server, dan breekt dat alle clients totdat ze het bijgewerkte profiel hebben.

## Controle achteraf

Het logboek van de service toont de onderhandelde instellingen (de servicenaam hangt af van je distributie, zie het artikel over OpenVPN-unit en logs):

```bash safe admin
sudo journalctl -u openvpn-server@server --since "10 minutes ago" | grep -Ei "cipher|TLS"
```

```text output
Data Channel: cipher 'AES-256-GCM', peer-id: 0
```

De voorbeeldregel is een aanwijzing voor wat je kunt verwachten; de exacte tekst hangt van de versie af.

- Een client met een ingetrokken certificaat kan niet meer verbinden (test in het lab).
- Een client zonder `tls-crypt` krijgt geen antwoord op zijn handshake.
- De server draait niet als root: `ps -o user= -C openvpn`.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Clients kunnen na wijziging niet verbinden | `tls-crypt`-sleutel ontbreekt of verschilt op de client | Profiel opnieuw uitrollen |
| `crl-verify` fout na verlopen CRL | CRL is verlopen | CRL vernieuwen en de service herladen |
| Cipher-onderhandeling mislukt | Oude clients ondersteunen alleen verouderde ciphers | Clients bijwerken, niet de server verzwakken |
| Server start niet na `user nobody` | Bestandsrechten op sleutelmap | Leesrechten voor de nieuwe gebruiker op benodigde bestanden regelen |

## Aanvullende maatregelen

- Authenticatie met certificaat plus een tweede factor in plaats van alleen een wachtwoord.
- Firewall op de server: alleen de VPN-poort open naar buiten, VPN-clients krijgen alleen toegang tot de benodigde netwerken.
- Houd OpenVPN bijgewerkt en monitor beveiligingsberichten.
---
id: nmap-baseline-ndiff-eigen-netwerk-wijzigingen
title: Wijzigingen in open poorten opsporen met Nmap-baseline en ndiff
category: security
subcategory: Beveiligingstests
description: Een basisscan van je eigen netwerk bewaren als XML en latere scans vergelijken met ndiff om nieuwe hosts of open poorten te ontdekken, met toestemmingsvereisten en een eenvoudige geplande controle.
kind: procedure
platform: Linux, Windows, macOS (Nmap)
version: Nmap 7.x; ndiff wordt met Nmap meegeleverd
difficulty: gemiddeld
tech: [Nmap, ndiff, Bash, cron]
tags: [nmap, ndiff, baseline, poortscan vergelijken, nieuwe open poort, shadow it, asset discovery, nmap xml, -oX, wijzigingsdetectie, security monitoring, geplande scan, cron, host discovery, netwerkinventarisatie]
wp: [P2-K2-W1, P2-K2-W2]
related: [kwetsbaarheden-scannen-nmap, vulnerability-management-cyclus, pentest-versus-vulnerability-scan, kwetsbaarhedenbevindingen-opvolgen]
rights: Nmap valt onder de Nmap Public Source License
status: unverified
errorcodes: []
source: Nmap Reference Guide en ndiff | https://nmap.org/book/ndiff-man.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een eenmalige scan zegt wat er nu open staat. Door een bewaarde scan (de baseline) met een latere scan te vergelijken zie je wat er is veranderd: een nieuwe host, een nieuw geopende poort of een verdwenen dienst. Dat is een eenvoudige vorm van wijzigingsdetectie voor je eigen netwerk.

> [!GEVAAR] Scan alleen netwerken die je beheert of waarvoor je schriftelijke toestemming hebt. Scannen zonder toestemming kan strafbaar zijn en veroorzaakt alarmen bij een IDS of SOC. Meld geplande scans vooraf bij de eigenaar van het netwerk en beperk de snelheid in kwetsbare omgevingen (printers, industriële systemen).

## Wanneer gebruik je dit?

- Je wilt weten of er sinds vorige maand nieuwe diensten of apparaten bij zijn gekomen.
- Je controleert na een wijziging of er alleen de bedoelde poorten zijn bijgekomen.
- Je zoekt naar schaduw-IT: apparaten of diensten buiten het beheer om.

## Stap 1: baseline maken

Sla de uitvoer als XML op met `-oX`. Hieronder staat een scan van de meest gebruikte 1000 poorten van een labnetwerk; `-sS` vraagt verhoogde rechten.

```bash safe admin
sudo nmap -sS --top-ports 1000 --open -oX baseline-2026-12-01.xml 192.168.56.0/24
```

| Optie | Betekenis |
| --- | --- |
| `-sS` | SYN-scan, vraagt verhoogde rechten |
| `--top-ports 1000` | Scant de 1000 meest voorkomende poorten |
| `--open` | Laat alleen open poorten zien |
| `-oX bestand` | Schrijft de uitvoer als XML |
| `192.168.56.0/24` | Doelbereik; vervang door je eigen netwerk |

Bewaar de baseline met een datum en op een plek met beperkte toegang. De uitkomst is gevoelige informatie over je netwerk.

## Stap 2: later opnieuw scannen met dezelfde opties

Gebruik exact dezelfde opties en hetzelfde bereik, anders zie je verschillen die door de scan komen en niet door het netwerk.

```bash safe admin
sudo nmap -sS --top-ports 1000 --open -oX scan-2026-12-08.xml 192.168.56.0/24
```

## Stap 3: vergelijken met ndiff

```bash safe
ndiff baseline-2026-12-01.xml scan-2026-12-08.xml
```

```text output
-Nmap 7.94 scan initiated Tue Dec  1 10:00:01 2026 as: nmap -sS --top-ports 1000 --open -oX baseline-2026-12-01.xml 192.168.56.0/24
+Nmap 7.94 scan initiated Tue Dec  8 10:00:01 2026 as: nmap -sS --top-ports 1000 --open -oX scan-2026-12-08.xml 192.168.56.0/24

 192.168.56.20:
-Not shown: 997 closed tcp ports
+Not shown: 996 closed tcp ports
+8080/tcp open  http-proxy
```

De uitvoer is een voorbeeld met verzonnen waarden. Regels met `+` zijn nieuw, regels met `-` zijn verdwenen. In het voorbeeld is op `192.168.56.20` poort 8080 erbij gekomen; dat is de vraag die je moet beantwoorden: bedoeld of niet?

## Wat doe je met een verschil?

| Verschil | Eerste vraag |
| --- | --- |
| Nieuwe host | Wie is de eigenaar en staat hij in de CMDB? |
| Nieuwe open poort | Is er een wijziging of change voor? Zo niet: onderzoek |
| Dienst veranderd van versie of product | Is er een update uitgevoerd? |
| Host verdwenen | Bewust uitgezet, of een storing? |

Leg de uitkomst vast. Een gewenste wijziging werk je bij in de baseline, een ongewenste handel je af als bevinding.

## Geplande controle (eenvoudig voorbeeld)

Een script dat wekelijks scant en alleen bij een verschil een bericht toont. Pas paden en bereik aan en laat een beheerder het testen.

```bash change
#!/bin/bash
cd /var/lib/portscan || exit 1
NU=scan-$(date +%F).xml
nmap -sS --top-ports 1000 --open -oX "$NU" 192.168.56.0/24 >/dev/null
DIFF=$(ndiff baseline.xml "$NU")
if [ -n "$DIFF" ]; then
  echo "$DIFF"
fi
```

Een cron-melding of ticket bij uitvoer sluit de cirkel; stuur het resultaat naar een kanaal dat iemand leest.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Veel ruis in de diff | Andere opties of tijdstip (apparaten uit) | Dezelfde opties en een vast tijdstip |
| Host lijkt verdwenen | Firewall of tijdelijk offline | Handmatig controleren |
| Diff toont alleen de commandoregel | Geen echte wijzigingen | Verwacht gedrag; geen actie |
| Scan blokkeert door IDS | Geen afstemming met security | Scan en bron vooraf aankondigen |

## Controle achteraf

- Baseline en latere scans staan met datum bewaard en versleuteld of afgeschermd.
- Elk verschil is verklaard, aangepast in de baseline of opgevolgd als incident of bevinding.
- De scanbron en het tijdstip zijn bij de netwerkbeheerders en security bekend.
---
id: ssh-totp-tweede-factor-pam-google-authenticator
title: SSH met een tweede factor: TOTP via PAM en AuthenticationMethods
category: security
subcategory: SSH-beveiliging
description: Een TOTP-code als tweede factor toevoegen aan SSH met libpam-google-authenticator en AuthenticationMethods, met veilige uitrol, lockout-preventie en controle.
kind: procedure
platform: Linux (Debian/Ubuntu), OpenSSH 8.7 of nieuwer
version: OpenSSH 8.7+ (oudere versies gebruiken ChallengeResponseAuthentication); libpam-google-authenticator
difficulty: gevorderd
tech: [OpenSSH, PAM, TOTP]
tags: [ssh 2fa, ssh mfa, totp, google authenticator, libpam-google-authenticator, authenticationmethods, kbdinteractiveauthentication, pam sshd, tweede factor, authenticator app, noodcodes, scratch codes, nullok, lockout, publickey keyboard-interactive]
wp: [P2-K2-W1, P2-K2-W2]
related: [ssh-hardening, linux-ssh-authentication-method-order, linux-sshd-config-validatie, mfa-authenticatie, linux-pam-authenticatie-faillock-wachtwoordbeleid, linux-ssh-sleutels]
rights: OpenSSH en de PAM-module zijn open source
status: unverified
errorcodes: [Permission denied (publickey,keyboard-interactive)]
source: OpenSSH sshd_config(5) man-pagina | https://man.openbsd.org/sshd_config | official | niet live gecontroleerd (2026-12)
source: Google Authenticator PAM-module (README) | https://github.com/google/google-authenticator-libpam | official | niet live gecontroleerd (2026-12)
---
## Doel

SSH-sleutels zijn sterk, maar een gestolen sleutelbestand is genoeg om in te loggen. Met een tweede factor in de vorm van een tijdgebonden code (TOTP) heeft een aanvaller ook het apparaat met de authenticator-app nodig.

> [!GEVAAR] Een foute SSH- of PAM-wijziging kan je buitensluiten. Houd een tweede, al ingelogde root-sessie open en zorg voor console- of hypervisortoegang voordat je de serverconfiguratie herlaadt. Test op een labserver.

> [!VERIFIEER] Optienamen en PAM-bestanden verschillen per distributie en versie. Controleer ze tegen de documentatie van je OpenSSH-versie.

## Wanneer gebruik je dit?

- Een server is bereikbaar vanaf een groter netwerk en sleutels alleen is niet genoeg.
- Een compliance-eis vraagt om meervoudige authenticatie voor beheertoegang.
- Je wilt een tweede factor zonder externe dienst of hardware.

## Stap 1: module installeren

```bash change admin
sudo apt install libpam-google-authenticator
```

## Stap 2: per gebruiker een geheim aanmaken

Elke gebruiker doet dit zelf, ingelogd als die gebruiker. Het programma toont een QR-code en noodcodes en schrijft `~/.google_authenticator`.

```bash change
google-authenticator
```

Scan de QR-code met een authenticator-app en bewaar de noodcodes (scratch codes) op een veilige plek. Beantwoord de vragen bewust, bijvoorbeeld: tijdgebonden tokens ja, bestand bijwerken ja, hergebruik van codes niet toestaan.

> [!INFO] Het bestand `~/.google_authenticator` bevat het geheim. Het moet voor andere gebruikers onleesbaar zijn. Een back-up van het geheim is een back-up van de tweede factor.

## Stap 3: PAM voor sshd instellen

In `/etc/pam.d/sshd` voeg je de module toe. Met `nullok` mogen gebruikers die nog geen geheim hebben tijdelijk zonder code inloggen, handig tijdens een gefaseerde uitrol; haal `nullok` weg als iedereen is overgezet.

```text
auth required pam_google_authenticator.so nullok
```

Wil je dat SSH met een sleutel alleen een code vraagt en niet ook een wachtwoord, zet dan de regel `@include common-auth` in dit bestand uit (commentaar ervoor).

## Stap 4: sshd instellen

In `/etc/ssh/sshd_config` (of een bestand in `sshd_config.d`):

```text
UsePAM yes
KbdInteractiveAuthentication yes
AuthenticationMethods publickey,keyboard-interactive
```

Controleer de configuratie, bekijk het effectieve resultaat en laad pas daarna:

```bash safe admin
sudo sshd -t
sudo sshd -T | grep -Ei 'authenticationmethods|kbdinteractive|usepam'
```

```bash change admin
sudo systemctl reload ssh
```

> [!LET OP] Op sommige distributies heet de service `sshd` in plaats van `ssh`. Op oudere OpenSSH-versies heet de optie `ChallengeResponseAuthentication`.

## Stap 4: testen vanaf een nieuwe sessie

Houd de bestaande sessie open en open een tweede:

```bash safe
ssh -v anna@192.168.56.20
```

In de uitvoer zie je eerst `Authentication succeeded (publickey)` en daarna de vraag om `Verification code:`.

## Parameters

| Instelling | Betekenis |
| --- | --- |
| `AuthenticationMethods publickey,keyboard-interactive` | Beide methoden moeten slagen, in die volgorde |
| `KbdInteractiveAuthentication yes` | Staat de vraag-antwoord-methode toe die PAM gebruikt |
| `UsePAM yes` | sshd gebruikt PAM voor de tweede stap |
| `nullok` | Gebruikers zonder geheim mogen nog door (alleen tijdens uitrol) |

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Codes worden altijd geweigerd | Tijd op server of telefoon wijkt af | NTP controleren (`timedatectl`) |
| Wachtwoord én code gevraagd | `common-auth` staat nog aan in `pam.d/sshd` | Include uitzetten als alleen sleutel plus code bedoeld is |
| `Permission denied (publickey,keyboard-interactive)` | Een van beide stappen faalt | `ssh -v` en `/var/log/auth.log` lezen |
| Gebruiker zonder geheim kan niet inloggen | `nullok` ontbreekt en geen `~/.google_authenticator` | Geheim aanmaken of tijdelijk `nullok` |
| Automatisering (scp, Ansible) valt om | Tweede factor niet mogelijk in een script | Aparte, beperkte serviceaccount-route met Match-blok en strenge beperkingen |

## Controle achteraf

- Een login met alleen sleutel (zonder code) wordt geweigerd.
- Een login met sleutel en juiste code slaagt.
- Noodcodes zijn veilig bewaard en elke gebruiker heeft ze.
- Het `auth.log` toont geen onverwachte fouten, en `nullok` is verwijderd zodra de uitrol klaar is.
---
id: ssh-audit-tool-eigen-server-beoordelen
title: Een eigen SSH-server beoordelen met ssh-audit en de resultaten omzetten naar sshd_config
category: security
subcategory: SSH-beveiliging
description: Met het hulpprogramma ssh-audit de algoritmen en bannerinformatie van een eigen SSH-server controleren, de fail- en warn-meldingen lezen en de aanbevelingen veilig doorvoeren met KexAlgorithms, Ciphers en MACs.
kind: procedure
platform: Linux
version: ssh-audit 2.x en OpenSSH 7.5 of nieuwer voor het +/-/^-voorvoegsel
difficulty: gevorderd
tech: [ssh-audit, OpenSSH]
tags: [ssh-audit, ssh algoritmen, kexalgorithms, ciphers, macs, hostkey algoritmen, sshd_config, ssh scan, fail warn info, ssh hardening audit, diffie-hellman group14, sha1, terrapin, kwetsbare algoritmen]
wp: [P2-K2-W1, P2-K2-W2]
related: [ssh-hardening, linux-ssh-ciphers-algorithms-audit, linux-sshd-config-validatie, linux-security-ssh-weak-key-review, linux-ssh-hostkey-rotatie, kwetsbaarheden-scannen-nmap]
rights: ssh-audit is open source (MIT)
status: unverified
errorcodes: []
source: ssh-audit project | https://github.com/jtesta/ssh-audit | official | niet live gecontroleerd (2026-12)
source: OpenSSH sshd_config(5) man-pagina | https://man.openbsd.org/sshd_config | official | niet live gecontroleerd (2026-12)
---
## Doel

`ssh-audit` verbindt met een SSH-server en toont welke sleuteluitwisseling, hostsleutels, ciphers en MAC-algoritmen worden aangeboden, met een beoordeling per algoritme. Je ziet in één overzicht wat verouderd of zwak is, zonder de configuratie te hoeven lezen.

> [!WAARSCHUWING] Gebruik ssh-audit alleen op servers die je zelf beheert of waarvoor je toestemming hebt. Het maakt echte verbindingen en verschijnt in de logs.

> [!VERIFIEER] De uitvoer en de beoordelingen veranderen per ssh-auditversie en worden bijgewerkt als er nieuwe kwetsbaarheden bekend worden. Gebruik de actuele versie en controleer aanbevelingen tegen de OpenSSH-documentatie.

## Wanneer gebruik je dit?

- Na een nieuwe installatie of upgrade wil je de algoritmen beoordelen.
- Een auditor vraagt om bewijs dat verouderde algoritmen zijn uitgeschakeld.
- Je wilt het effect van je `sshd_config`-wijzigingen zien.

## Installeren

Beschikbaar als pakket op sommige distributies of via pip:

```bash change admin
sudo apt install ssh-audit
```

```bash change
python3 -m pip install --user ssh-audit
```

## Uitvoeren

```bash safe
ssh-audit 192.168.56.20
ssh-audit -p 2222 192.168.56.20
```

## De uitvoer lezen

De uitvoer is opgebouwd uit blokken: algemene informatie (banner, software), daarna per categorie (key exchange, host-key, encryption, MAC) de aangeboden algoritmen, en tot slot aanbevelingen.

| Label | Betekenis |
| --- | --- |
| `[fail]` | Algoritme is zwak of kapot; uitschakelen |
| `[warn]` | Algoritme is te verbeteren of niet meer aanbevolen |
| `[info]` | Aanvullende informatie, bijvoorbeeld sinds welke versie het algoritme bestaat |
| `(rec)` | Aanbeveling: algoritme verwijderen (`-`) of toevoegen (`+`) |

```text output
(kex) diffie-hellman-group14-sha1   -- [fail] using broken SHA-1 hash algorithm
(rec) -diffie-hellman-group14-sha1  -- kex algorithm to remove
```

De regels hierboven zijn een illustratief voorbeeld; je eigen uitvoer hangt af van server en versie.

## Aanbevelingen doorvoeren

In `sshd_config` kun je de standaardlijst aanpassen met een voorvoegsel. Een `-` verwijdert algoritmen uit de standaardlijst, een `+` voegt toe, een `^` plaatst vooraan. Zo hoef je de hele lijst niet te herschrijven en verliest je configuratie niet de nieuwe standaardwaarden van latere OpenSSH-versies.

```text
KexAlgorithms -diffie-hellman-group14-sha1
Ciphers -aes128-cbc,aes192-cbc,aes256-cbc
MACs -hmac-sha1,hmac-sha1-etm@openssh.com
```

Controleer het resultaat en laad pas daarna:

```bash safe admin
sudo sshd -t
sudo sshd -T | grep -Ei '^(kexalgorithms|ciphers|macs)'
```

```bash change admin
sudo systemctl reload ssh
```

> [!LET OP] Schakel je een algoritme uit dat een bestaande client nog nodig heeft, dan kan die client niet meer verbinden. Controleer eerst welke clients je hebt (automatisering, back-upsoftware, netwerkapparatuur) en test met een tweede sessie open.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `sshd -t` meldt een onbekend algoritme | Algoritme bestaat niet in jouw OpenSSH-versie | Lijst uit `ssh -Q kex`, `ssh -Q cipher`, `ssh -Q mac` gebruiken |
| Oude client kan niet meer verbinden | Algoritme dat hij nodig heeft is uitgeschakeld | Client bijwerken; tijdelijke uitzondering in een Match-blok met einddatum |
| Waarschuwing blijft bij hostsleutels | Oude sleuteltypen zijn nog aanwezig | Zie het artikel over hostkey-rotatie voor veilig vervangen |
| Uitvoer verschilt na update van ssh-audit | Nieuwe regels in de tool | Dit is verwacht; vergelijk met dezelfde versie |

## Controle achteraf

- `ssh-audit` toont geen `[fail]` meer en alleen bewuste `[warn]`-regels.
- Alle bestaande beheerverbindingen werken nog (test elke clientsoort).
- De wijziging en de resultaten voor en na zijn vastgelegd, bijvoorbeeld in je changeverzoek.
---
id: ssh-gebruikerscertificaten-uitgeven-korte-levensduur
title: SSH-gebruikerscertificaten uitgeven met ssh-keygen -s (korte levensduur)
category: security
subcategory: SSH-beveiliging
description: Een eigen SSH-CA gebruiken om gebruikerscertificaten met beperkte geldigheid en principals uit te geven, TrustedUserCAKeys op de server instellen en het resultaat in de logs controleren.
kind: procedure
platform: Linux, OpenSSH 7.x of nieuwer
version: OpenSSH 7.x en nieuwer
difficulty: gevorderd
tech: [OpenSSH, ssh-keygen]
tags: [ssh certificaten, ssh ca, ssh-keygen -s, trustedusercakeys, authorizedprincipalsfile, principals, korte levensduur, short-lived certificates, authorized_keys vervangen, certificate validity, key id, ssh cert, source-address, krl, revokedkeys]
wp: [P2-K2-W1, P2-K2-W2]
related: [linux-ssh-hostcertificate-knownhosts, linux-ssh-sleutels, ssh-hardening, linux-ssh-authorized-keys-rechten, linux-ops-user-offboarding-host-keys, cryptografische-sleutels-levenscyclus]
rights: OpenSSH is open source (BSD)
status: unverified
errorcodes: []
source: OpenSSH ssh-keygen(1) man-pagina, sectie CERTIFICATES | https://man.openbsd.org/ssh-keygen | official | niet live gecontroleerd (2026-12)
source: OpenSSH sshd_config(5) man-pagina | https://man.openbsd.org/sshd_config | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij gewone SSH-sleutels moet je de publieke sleutel van elke gebruiker op elke server in `authorized_keys` zetten en bij vertrek weer verwijderen. Met SSH-certificaten tekent een CA de publieke sleutel van de gebruiker, met een geldigheidsperiode en de namen (principals) waarmee hij mag inloggen. Servers vertrouwen alleen de CA en hoeven geen lijst van gebruikerssleutels bij te houden.

> [!VERIFIEER] Opties en uitvoer kunnen per OpenSSH-versie verschillen. Test de procedure op een labserver en lees `ssh-keygen(1)`.

## Wanneer gebruik je dit?

- Je beheert veel servers en wilt geen `authorized_keys` per host bijhouden.
- Je wilt toegang laten verlopen zonder iets op elke server op te ruimen (bijvoorbeeld een certificaat van één dag).
- Je wilt in de logs zien welk certificaat (en welke identiteit) bij een login hoort.

## Stap 1: de CA-sleutel maken

De privésleutel van de CA is het kostbaarste onderdeel van dit systeem. Bewaar hem offline of in een beveiligd systeem en met een wachtwoordzin.

```bash change
ssh-keygen -t ed25519 -f ssh_user_ca -C "lab ssh user ca"
```

## Stap 2: een gebruikerscertificaat uitgeven

De gebruiker heeft een eigen sleutelpaar, bijvoorbeeld `anna_key` en `anna_key.pub`. De CA tekent de publieke sleutel:

```bash change
ssh-keygen -s ssh_user_ca -I anna-2026-12-02 -n anna -V +1d anna_key.pub
```

Dit maakt `anna_key-cert.pub`.

| Optie | Betekenis |
| --- | --- |
| `-s ssh_user_ca` | De privésleutel van de CA waarmee wordt ondertekend |
| `-I anna-2026-12-02` | Identiteit (key ID); komt in de serverlogs terug |
| `-n anna` | Principal(s): de namen waarmee het certificaat mag inloggen; meerdere met komma |
| `-V +1d` | Geldigheid: vanaf nu tot een dag later (ook bijvoorbeeld `+8h` of `+52w`) |
| `-O ...` | Opties en extensies, zoals `source-address=192.168.56.0/24` of `clear` om standaardextensies te wissen |

Inhoud controleren:

```bash safe
ssh-keygen -L -f anna_key-cert.pub
```

## Stap 3: server laten vertrouwen op de CA

Kopieer alleen de publieke CA-sleutel naar de server en wijs ernaar in `/etc/ssh/sshd_config`:

```text
TrustedUserCAKeys /etc/ssh/ssh_user_ca.pub
```

Optioneel beperk je met een principals-bestand per gebruikersaccount welke principals het account mogen gebruiken:

```text
AuthorizedPrincipalsFile /etc/ssh/auth_principals/%u
```

Zonder dit bestand mag een certificaat inloggen als het account gelijk is aan een van de principals. Controleer, laad en test:

```bash safe admin
sudo sshd -t
```

```bash change admin
sudo systemctl reload ssh
```

## Stap 4: inloggen met het certificaat

De SSH-client zoekt `anna_key-cert.pub` automatisch naast `anna_key`:

```bash safe
ssh -i anna_key anna@192.168.56.20
```

## Controle in het logboek

```bash safe admin
sudo grep "Accepted publickey" /var/log/auth.log | tail -n 3
```

```text output
Accepted publickey for anna from 192.168.56.31 port 52044 ssh2: ED25519-CERT SHA256:abc... ID anna-2026-12-02 (serial 0) CA ED25519 SHA256:def...
```

De voorbeeldregel is verkort en verzonnen; let op `-CERT` en de key ID. Daarmee zie je dat de login met een certificaat gebeurde en welke identiteit erbij hoort.

## Intrekking en levensduur

Het belangrijkste beheersmiddel is een korte geldigheid: een gestolen certificaat van een dag is snel waardeloos. Voor eerder intrekken kan sshd een lijst met ingetrokken sleutels lezen via `RevokedKeys`; het aanmaken en onderhouden van zo'n lijst (KRL) staat in `ssh-keygen(1)`.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Certificaat geweigerd | Verlopen of nog niet geldig (klok) | `ssh-keygen -L` en de tijd op client en server controleren |
| Geweigerd ondanks geldig certificaat | Principal komt niet overeen met accountnaam of principals-bestand | `-n` aanpassen of het bestand corrigeren |
| Client gebruikt geen certificaat | Bestand heet niet `<sleutel>-cert.pub` of staat elders | `-o CertificateFile=...` of hernoemen |
| Bestaande `authorized_keys` blijft werken | Certificaat vervangt ze niet automatisch | Oude sleutels bewust opruimen |

## Controle achteraf

- De server heeft alleen de publieke CA-sleutel; de privésleutel staat offline.
- Certificaten zijn kort geldig en hebben een key ID die naar een persoon of ticket leidt.
- Het offboardingproces trekt de uitgifte van nieuwe certificaten in, in plaats van overal sleutels te verwijderen.
---
id: webserver-security-headers-nginx-apache-instellen
title: Security headers instellen op nginx en Apache (nosniff, X-Frame-Options, Referrer-Policy)
category: security
subcategory: Webserver-hardening
description: De veelgebruikte beveiligingsheaders X-Content-Type-Options, X-Frame-Options, Referrer-Policy en Permissions-Policy in nginx en Apache instellen, de add_header-valkuil kennen en het resultaat met curl controleren.
kind: procedure
platform: Linux, nginx, Apache
version: nginx 1.x; Apache 2.4 met mod_headers
difficulty: gemiddeld
tech: [nginx, Apache, HTTP headers, curl]
tags: [security headers, x-content-type-options, nosniff, x-frame-options, clickjacking, referrer-policy, permissions-policy, add_header, always, mod_headers, header always set, headers controleren, curl -I, webserver hardening, frame-ancestors]
wp: [P2-K2-W1, P2-K2-W2]
related: [linux-security-csp-header-review, linux-security-https-hsts-server-check, linux-security-nginx-server-tokens, linux-security-nginx-config-test, linux-security-apache-config-test, owasp-top-10-basis-beheer]
rights: nginx en Apache zijn open source
status: practice
errorcodes: []
source: nginx ngx_http_headers_module documentatie | https://nginx.org/en/docs/http/ngx_http_headers_module.html | official | niet live gecontroleerd (2026-12)
source: MDN Web Docs, HTTP headers | https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers | official | niet live gecontroleerd (2026-12)
source: Apache mod_headers documentatie | https://httpd.apache.org/docs/2.4/mod/mod_headers.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Met een paar HTTP-responseheaders vertel je de browser hoe hij je pagina's veilig moet behandelen. Ze vervangen geen veilige code, maar maken veel aanvallen (clickjacking, MIME-sniffing, onnodig lekken van adressen) moeilijker. Content-Security-Policy en HSTS hebben eigen artikelen; dit artikel gaat over de overige basisset en over het goed instellen ervan.

## Wanneer gebruik je dit?

- Een scan of audit meldt ontbrekende headers.
- Je zet een nieuwe site op en wilt een veilige basis.
- Je wilt controleren of een header ook op foutpagina's en subpaden aanwezig is.

## De basisset

| Header | Voorbeeldwaarde | Effect |
| --- | --- | --- |
| `X-Content-Type-Options` | `nosniff` | Browser raadt het inhoudstype niet; voorkomt dat bijvoorbeeld een upload als script wordt uitgevoerd |
| `X-Frame-Options` | `SAMEORIGIN` of `DENY` | Beperkt in welke frames je pagina mag verschijnen (tegen clickjacking) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Beperkt hoeveel van je URL naar andere sites gaat |
| `Permissions-Policy` | `geolocation=(), camera=(), microphone=()` | Schakelt browsermogelijkheden uit die je pagina niet nodig heeft |

> [!INFO] `X-Frame-Options` wordt op termijn vervangen door de CSP-directive `frame-ancestors`. Gebruik beide als oudere browsers moeten worden ondersteund. De oude header `X-XSS-Protection` is achterhaald; schakel hem niet in.

## nginx

Plaats ze in het `server`-blok. Met `always` worden de headers ook op foutantwoorden (4xx, 5xx) meegestuurd.

```nginx change
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(), camera=(), microphone=()" always;
```

> [!LET OP] In nginx worden `add_header`-regels van een hoger niveau niet overgenomen zodra een lager niveau (bijvoorbeeld een `location`) zelf een `add_header` bevat. Zet je in een `location` één eigen header, dan verdwijnen de headers uit het `server`-blok voor die locatie. Herhaal ze dan, of gebruik een gedeeld `include`-bestand.

Test en laad:

```bash change admin
sudo nginx -t && sudo systemctl reload nginx
```

## Apache

Zet de module aan en voeg de regels toe aan de vhost of een conf-bestand.

```bash change admin
sudo a2enmod headers
```

```apache change
Header always set X-Content-Type-Options "nosniff"
Header always set X-Frame-Options "SAMEORIGIN"
Header always set Referrer-Policy "strict-origin-when-cross-origin"
Header always set Permissions-Policy "geolocation=(), camera=(), microphone=()"
```

```bash change admin
sudo apachectl configtest && sudo systemctl reload apache2
```

## Controle met curl

```bash safe
curl -sI https://www.voorbeeld.nl/ | grep -iE 'x-content-type|x-frame|referrer-policy|permissions-policy'
curl -sI https://www.voorbeeld.nl/bestaat-niet | grep -iE 'x-content-type|x-frame'
```

```text output
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), camera=(), microphone=()
```

De tweede opdracht test een niet-bestaand pad (404); de headers horen er ook te staan. De uitvoer is een voorbeeld.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Header ontbreekt op een deel van de site | `add_header` in een `location` overschrijft het hogere niveau | Header herhalen of includen |
| Header ontbreekt op foutpagina's | `always` vergeten | `always` toevoegen |
| Header verschijnt dubbel | Zowel proxy als achterliggende applicatie zet hem | Op één plaats instellen |
| Pagina in een eigen iframe werkt niet meer | `X-Frame-Options: DENY` of `SAMEORIGIN` bij een legitieme inbedding | Bewust kiezen: `frame-ancestors` met toegestane partners |
| `Header` onbekend in Apache | `mod_headers` niet actief | `a2enmod headers` |

## Controle achteraf

- Alle vier de headers staan op de hoofdpagina, op een bestaand subpad en op een 404.
- De site werkt nog functioneel, ook ingesloten delen en externe widgets.
- De instellingen staan in versiebeheer, zodat ze na een herinstallatie niet verloren gaan.
---
id: sessiecookies-beveiligen-secure-httponly-samesite
title: Sessiecookies beveiligen met Secure, HttpOnly, SameSite en cookie-prefixen
category: security
subcategory: Webserver-hardening
description: De cookieattributen Secure, HttpOnly en SameSite en de prefixen __Host- en __Secure- uitleggen, controleren met curl en afdwingen in nginx, Apache of PHP.
kind: reference
platform: Platformonafhankelijk, nginx, Apache, PHP
version: nginx 1.19.3 of nieuwer voor proxy_cookie_flags; Apache 2.4; PHP 7.3 of nieuwer voor samesite
difficulty: gemiddeld
tech: [HTTP, nginx, Apache, PHP, curl]
tags: [cookies, set-cookie, secure, httponly, samesite, lax, strict, none, __host-, __secure-, sessiecookie, session cookie, proxy_cookie_flags, php session cookie_secure, cookie beveiligen, sessie hijacking, xss, csrf]
wp: [P2-K2-W1, P2-K2-W2]
related: [owasp-top-10-basis-beheer, webserver-security-headers-nginx-apache-instellen, csrf-bescherming-tokens-samesite-origin, xss-voorkomen-uitvoer-encoding-csp, linux-security-https-hsts-server-check, oauth2-oidc-jwt-authenticatie-applicaties]
rights: Geen bijzondere licentie
status: practice
errorcodes: []
source: MDN Web Docs, Set-Cookie | https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie | official | niet live gecontroleerd (2026-12)
source: nginx ngx_http_proxy_module documentatie | https://nginx.org/en/docs/http/ngx_http_proxy_module.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een sessiecookie is voor een webapplicatie het bewijs dat je bent ingelogd. Wie hem steelt, is jou. Met een paar attributen bij de `Set-Cookie`-header beperk je hoe de browser hem verstuurt en wie hem kan lezen.

## Wanneer gebruik je dit?

- Je beheert een webapplicatie of een reverse proxy en wilt de sessie beschermen.
- Een scan meldt cookies zonder `Secure` of `HttpOnly`.
- Je wilt begrijpen waarom een cookie niet wordt meegestuurd na een koppeling van een andere site.

## Attributen

| Attribuut | Doet | Beschermt tegen |
| --- | --- | --- |
| `Secure` | Cookie wordt alleen over HTTPS verstuurd | Meeluisteren op een onversleutelde verbinding |
| `HttpOnly` | JavaScript kan de cookie niet lezen | Diefstal van de sessie via XSS |
| `SameSite=Lax` | Cookie gaat niet mee bij de meeste cross-site subverzoeken (wel bij normale navigatie via een link) | Veel vormen van CSRF |
| `SameSite=Strict` | Cookie gaat alleen mee bij verkeer binnen dezelfde site | CSRF, maar kan vervelend zijn bij links van buitenaf |
| `SameSite=None` | Cookie gaat ook cross-site mee; vereist `Secure` | Niets; alleen voor bewuste cross-site gebruik |
| `Path=/` en `Max-Age` | Bereik en levensduur | Onnodig lange sessies |

De prefixen `__Secure-` en `__Host-` voor de cookienaam dwingen de browser extra regels af. `__Host-` vereist `Secure`, `Path=/` en geen `Domain`-attribuut, waardoor de cookie niet door subdomeinen kan worden overschreven.

## Wat zegt mijn applicatie nu?

```bash safe
curl -sI https://app.voorbeeld.nl/login | grep -i '^set-cookie'
```

```text output
Set-Cookie: __Host-sessie=3f9a1c...; Path=/; Secure; HttpOnly; SameSite=Lax
```

De waarde is een voorbeeld. Ontbreken `Secure` of `HttpOnly`, dan is dat een bevinding.

## Afdwingen in nginx als reverse proxy

Wil de applicatie het niet zelf instellen, dan kan nginx de vlaggen bij het doorsturen toevoegen (nginx 1.19.3 of nieuwer):

```nginx change
proxy_cookie_flags ~ secure httponly samesite=lax;
```

```bash change admin
sudo nginx -t && sudo systemctl reload nginx
```

## Afdwingen in Apache

Met `mod_headers` voeg je vlaggen toe aan de uitgaande cookie. Controleer het resultaat, want de regel voegt het attribuut blind aan elke cookie toe.

```apache change
Header always edit Set-Cookie ^(.*)$ "$1; HttpOnly; Secure"
```

## Afdwingen in PHP

In `php.ini` (de optie `session.cookie_samesite` bestaat vanaf PHP 7.3):

```ini change
session.cookie_secure = 1
session.cookie_httponly = 1
session.cookie_samesite = "Lax"
```

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Cookie verdwijnt na instellen van `Secure` | Site draait (ook) op HTTP | Overal HTTPS gebruiken met HSTS |
| Dubbele `Secure` of `HttpOnly` in de header | Zowel app als proxy voegen het toe | Op een plaats instellen |
| Login van externe partner (SSO) werkt niet met `Strict` | Cookie wordt niet meegestuurd bij navigatie van buiten | `Lax` gebruiken of de flow herontwerpen |
| `SameSite=None` zonder `Secure` wordt genegeerd | Browser weigert | `Secure` toevoegen |
| Cookie via JavaScript nodig (bijvoorbeeld voor een taalvoorkeur) | `HttpOnly` blokkeert lezen | Alleen voor niet-gevoelige cookies uitzonderen |

## Controle achteraf

- Elke sessie- of authenticatiecookie heeft `Secure`, `HttpOnly` en een bewuste `SameSite`-waarde.
- De cookie wordt na uitloggen ongeldig gemaakt op de server, niet alleen verwijderd in de browser.
- Cookiewijzigingen zijn gecontroleerd met een echte login in een testomgeving.

> [!LET OP] Cookieattributen zijn een extra laag. Ze vervangen geen invoervalidatie, uitvoer-encoding of CSRF-tokens in de applicatie.
---
id: xss-voorkomen-uitvoer-encoding-csp
title: Cross-site scripting (XSS) voorkomen: uitvoer-encoding, veilige DOM-API's en CSP als vangnet
category: security
subcategory: Webapplicatiebeveiliging
description: Soorten XSS, de belangrijkste mitigaties (contextgebonden uitvoer-encoding, textContent in plaats van innerHTML, sanitizen, CSP en HttpOnly) en een veilige test op een eigen applicatie met curl.
kind: concept
platform: Platformonafhankelijk
version: Conceptueel; voorbeelden in PHP en JavaScript
difficulty: gemiddeld
tech: [HTTP, PHP, JavaScript, curl]
tags: [xss, cross-site scripting, reflected xss, stored xss, dom xss, output encoding, uitvoer encoden, htmlspecialchars, textcontent, innerhtml, dompurify, csp, content security policy, httponly, owasp, injectie, sanitizen]
wp: [P2-K2-W1, P2-K2-W2]
related: [owasp-top-10-basis-beheer, linux-security-csp-header-review, sessiecookies-beveiligen-secure-httponly-samesite, webserver-security-headers-nginx-apache-instellen, sql-injectie-voorkomen-prepared-statements, csrf-bescherming-tokens-samesite-origin]
rights: Geen bijzondere licentie
status: practice
errorcodes: []
source: OWASP Cheat Sheet Series, Cross Site Scripting Prevention | https://cheatsheetseries.owasp.org/ | official | niet live gecontroleerd (2026-12)
source: MDN Web Docs, Content Security Policy | https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij XSS laat een aanvaller een webpagina scriptcode uitvoeren in de browser van een andere gebruiker, omdat de applicatie door de aanvaller bepaalde tekst als HTML of script toont. Het gevolg: sessiediefstal, acties namens de gebruiker, nepformulieren. Dit artikel laat zien hoe je het voorkomt en hoe je het op een eigen applicatie test.

> [!WAARSCHUWING] Test alleen op applicaties die je zelf beheert of waarvoor je schriftelijke toestemming hebt, bij voorkeur in een testomgeving met testgegevens.

## Soorten

| Soort | Waar zit het probleem | Voorbeeld |
| --- | --- | --- |
| Reflected | Invoer uit het verzoek komt direct terug in het antwoord | Zoekpagina die `?q=` ongefilterd toont |
| Stored | Ingevoerde tekst wordt opgeslagen en later aan anderen getoond | Reactie of profielnaam |
| DOM-based | Scriptcode in de browser schrijft invoer als HTML naar de pagina | `element.innerHTML = location.hash` |

## De belangrijkste maatregel: uitvoer-encoding per context

Behandel elke waarde die niet van jezelf is als tekst en codeer hem voor de plek waar hij komt: HTML-tekst, HTML-attribuut, JavaScript, URL of CSS. Een gewone HTML-encoding is niet genoeg binnen een scriptblok of een URL.

In PHP voor HTML-tekst en attributen:

```php safe
<?php echo htmlspecialchars($zoekterm, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); ?>
```

In JavaScript tekst toewijzen via `textContent` in plaats van `innerHTML`:

```javascript safe
const uitvoer = document.getElementById("resultaat");
uitvoer.textContent = gebruikersInvoer;   // veilig: wordt als tekst getoond
// uitvoer.innerHTML = gebruikersInvoer;  // onveilig bij ongecontroleerde invoer
```

> [!INFO] Moderne sjabloonengines (zoals die van veel frameworks) coderen standaard. Het gevaar zit in het uitzetten ervan (`raw`, `|safe`, `v-html`, `dangerouslySetInnerHTML`). Behandel elk gebruik daarvan als een reviewpunt.

## Moet er toch HTML van gebruikers worden getoond?

Gebruik een beproefde sanitizer, bijvoorbeeld DOMPurify in de browser of een bibliotheek aan serverzijde, met een lijst toegestane tags. Schrijf geen eigen filter met reguliere expressies; die zijn vrijwel altijd te omzeilen.

## CSP en cookies als vangnet

Een Content-Security-Policy beperkt vanwaar scripts mogen komen en kan veel schade van een gemiste XSS beperken. Een strenge basis:

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'
```

Zet `HttpOnly` op sessiecookies zodat een XSS ze niet kan uitlezen (zie het cookie-artikel). Beide maatregelen verminderen de schade; ze repareren de kwetsbaarheid niet.

## Veilige test op een eigen applicatie

Stuur een onschuldige herkenbare tekenreeks mee en kijk of hij onveranderd in de HTML terugkomt. Zie je `<b>` terug als ruwe tekens, dan wordt invoer niet gecodeerd; zie je `&lt;b&gt;`, dan wel.

```bash safe
curl -s 'http://192.168.56.20:8080/zoek?q=%3Cb%3Etesttekst%3C/b%3E' | grep -o '.\{20\}testtekst.\{10\}'
```

```text output
&lt;b&gt;testtekst&lt;/b&gt;
```

De uitvoer is een voorbeeld van een goed resultaat. Staat er `<b>testtekst</b>`, dan is het veld kwetsbaar voor HTML-injectie en dus waarschijnlijk voor XSS. Test ook opgeslagen velden (profielnaam, opmerkingen) en parameters in koppen of pagina-fragmenten.

## Parameters

| Techniek | Wat het doet |
| --- | --- |
| Uitvoer-encoding | Maakt van `<` de tekst `&lt;` zodat de browser het niet als tag leest |
| `textContent` | Schrijft tekst zonder HTML te interpreteren |
| Sanitizer | Verwijdert gevaarlijke tags en attributen uit toegestane HTML |
| CSP | Browserbeleid dat inline en externe scripts beperkt |
| `HttpOnly` | Cookie onzichtbaar voor JavaScript |

## Veelvoorkomende fouten

| Fout | Gevolg | Oplossing |
| --- | --- | --- |
| Invoer filteren in plaats van uitvoer encoderen | Omzeilbaar, of kapotte data | Opslaan zoals het is, coderen bij tonen |
| Verkeerde context (HTML-encoding in een scriptblok) | XSS blijft mogelijk | Encoding passend bij de context |
| `innerHTML` met serverdata | DOM-XSS | `textContent` of een sanitizer |
| CSP met `unsafe-inline` en `unsafe-eval` | Nauwelijks bescherming | Inline script vermijden, nonces of hashes gebruiken |

## Controle achteraf

- Een testtekenreeks met `<`, `>`, `"` en `'` komt in elke context gecodeerd terug.
- CSP-rapportage (of de ontwikkelaarstools van de browser) toont geen geblokkeerde inline scripts van de eigen pagina.
- Code review bevat een controle op ongecodeerde uitvoer en op `innerHTML`-gebruik.
---
id: csrf-bescherming-tokens-samesite-origin
title: CSRF voorkomen: anti-CSRF-tokens, SameSite-cookies en Origin-controle
category: security
subcategory: Webapplicatiebeveiliging
description: Uitleg van cross-site request forgery, de beschermingslagen (tokens, SameSite, Origin-controle, herauthenticatie) en een veilige testmethode met curl op een eigen applicatie.
kind: concept
platform: Platformonafhankelijk
version: Conceptueel
difficulty: gemiddeld
tech: [HTTP, HTML, curl]
tags: [csrf, cross-site request forgery, anti-csrf token, synchronizer token, double submit cookie, samesite, origin header, referer, sessie, formulier, state-changing request, xsrf, owasp, webapplicatie, curl test]
wp: [P2-K2-W1, P2-K2-W2]
related: [owasp-top-10-basis-beheer, sessiecookies-beveiligen-secure-httponly-samesite, xss-voorkomen-uitvoer-encoding-csp, rest-api-headers-auth-curl-postman, oauth2-oidc-jwt-authenticatie-applicaties, webserver-security-headers-nginx-apache-instellen]
rights: Geen bijzondere licentie
status: practice
errorcodes: [403 Forbidden]
source: OWASP Cheat Sheet Series, Cross-Site Request Forgery Prevention | https://cheatsheetseries.owasp.org/ | official | niet live gecontroleerd (2026-12)
source: MDN Web Docs, Cookies en SameSite | https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij CSRF zorgt een aanvaller dat de browser van een ingelogde gebruiker, zonder dat die het merkt, een verzoek naar een andere site stuurt, bijvoorbeeld om een wachtwoord of IBAN te wijzigen. De browser stuurt automatisch de sessiecookie mee, dus de server ziet een geldige sessie. Dit artikel beschrijft de maatregelen en hoe je ze test.

## Wanneer is CSRF relevant?

- De applicatie gebruikt sessiecookies (of een andere automatisch meegestuurde inlog, zoals basic auth).
- Er zijn verzoeken die iets wijzigen (formulier-POST, wijzig e-mailadres, verwijder account).
- Een API met een Bearer-token in een eigen header (niet in een cookie) loopt dit risico veel minder, omdat een andere site die header niet automatisch kan toevoegen.

## Beschermingslagen

| Maatregel | Werking |
| --- | --- |
| Anti-CSRF-token | De server geeft per sessie een onvoorspelbaar token mee in het formulier; bij elk wijzigend verzoek moet het terugkomen en kloppen |
| `SameSite`-cookie | De browser stuurt de sessiecookie niet mee bij cross-site subverzoeken (`Lax`) of cross-site verkeer helemaal (`Strict`) |
| Origin- of Referer-controle | De server weigert wijzigende verzoeken waarvan `Origin` niet naar de eigen site wijst |
| Aangepaste header voor API's | Een eigen header (bijvoorbeeld `X-Requested-With`) kan een andere site niet zomaar meesturen |
| Herauthenticatie | Voor gevoelige acties wordt het wachtwoord of een tweede factor opnieuw gevraagd |
| Geen wijzigingen via GET | Een GET-verzoek mag nooit gegevens wijzigen |

Gebruik meerdere lagen: `SameSite` is een goede basis, maar vervangt tokens niet volledig (bijvoorbeeld bij verouderde browsers en bij aanvallen vanaf subdomeinen van dezelfde site).

## Voorbeeld van een formulier met token

```html safe
<form method="post" action="/profiel/email">
  <input type="hidden" name="csrf_token" value="b7e3f1a9c2...">
  <input type="email" name="email">
  <button type="submit">Opslaan</button>
</form>
```

Het token is een voorbeeld. De server vergelijkt het meegestuurde token met het token in de sessie van de gebruiker en weigert het verzoek bij een verschil, bijvoorbeeld met `403 Forbidden`.

## Veilige test op een eigen applicatie

Met een geldige sessie, maar zonder token, hoort een wijzigend verzoek te mislukken.

```bash safe
curl -i -X POST -b "sessie=TESTSESSIE" -d "email=test@voorbeeld.nl" http://192.168.56.20:8080/profiel/email
```

```text output
HTTP/1.1 403 Forbidden
```

Antwoordt de server met een succes, dan accepteert hij wijzigingen zonder token. Test dit alleen met een testaccount in een testomgeving. Controleer daarna met een verkeerd token en met een token van een andere sessie; beide moeten ook worden geweigerd.

## Parameters

| Onderdeel | Eis |
| --- | --- |
| Token | Willekeurig (uit een cryptografische generator), niet raadbaar, gekoppeld aan de sessie |
| Controle | Op elk wijzigend verzoek (POST, PUT, PATCH, DELETE) |
| Opslag | Niet in een cookie zonder aanvullende controle en niet in de URL |
| Levensduur | Hooguit gelijk aan de sessie |

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Token wordt alleen op het formulier gecontroleerd, niet op de API-route | Meerdere paden naar dezelfde actie | Controle centraal in een middleware |
| GET-link wijzigt gegevens | Verkeerde HTTP-methode | Wijzigen alleen via POST/PUT/DELETE |
| Token staat in de URL | Lekt via logs en Referer | Alleen in formuliervelden of headers |
| Controle ontbreekt voor login en uitloggen | Aanvaller kan de gebruiker uitloggen of laten inloggen op een eigen account | Ook die verzoeken beschermen |
| Alles geweigerd na uitrol | Token wordt niet meegestuurd door een ander frontend | Frontend aanpassen en testen |

## Controle achteraf

- Elk wijzigend verzoek zonder geldig token wordt geweigerd.
- Sessiecookies hebben een bewuste `SameSite`-waarde (zie het cookie-artikel).
- Een testscript of automatische test borgt dit bij toekomstige wijzigingen.
---
id: idor-broken-access-control-autorisatie-testen
title: Broken Access Control en IDOR: autorisatie per object ontwerpen en testen
category: security
subcategory: Webapplicatiebeveiliging
description: Het verschil tussen horizontale en verticale rechtenescalatie, hoe een IDOR ontstaat, hoe je autorisatie per object afdwingt en hoe je dit met twee testaccounts en curl controleert.
kind: concept
platform: Platformonafhankelijk
version: Conceptueel
difficulty: gevorderd
tech: [HTTP, REST, SQL, curl]
tags: [broken access control, idor, insecure direct object reference, autorisatie, object-level authorization, horizontale escalatie, verticale escalatie, forced browsing, deny by default, owasp, rbac, api beveiliging, bola, toegangscontrole, testaccount]
wp: [P2-K2-W1, P2-K2-W2]
related: [owasp-top-10-basis-beheer, identity-access-management-ontwerp-rbac-abac, cia-triad-least-privilege, rest-api-headers-auth-curl-postman, database-beveiliging-least-privilege-auditing, oauth2-oidc-jwt-authenticatie-applicaties]
rights: Geen bijzondere licentie
status: practice
errorcodes: [401, 403, 404]
source: OWASP Cheat Sheet Series, Authorization en IDOR Prevention | https://cheatsheetseries.owasp.org/ | official | niet live gecontroleerd (2026-12)
source: OWASP Top 10 | https://owasp.org/www-project-top-ten/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Broken Access Control betekent dat een gebruiker meer kan zien of doen dan hem is toegestaan. In de OWASP Top 10 (editie 2021) staat deze categorie bovenaan; of de nummering in latere edities anders is, controleer je op de OWASP-site. Een veelvoorkomende vorm is IDOR: de applicatie gebruikt een identificatie uit het verzoek (`/orders/1042`) zonder te controleren of deze gebruiker dat object mag zien.

## Soorten

| Soort | Voorbeeld |
| --- | --- |
| Horizontaal | Gebruiker A opent de factuur van gebruiker B door het nummer te wijzigen |
| Verticaal | Een gewone gebruiker roept een beheerfunctie aan (`/admin/gebruikers`) |
| Forced browsing | Een pagina die niet in het menu staat, is wel te bereiken via de URL |
| Methode-gebaseerd | `GET` is beveiligd, maar `PUT` of `DELETE` op dezelfde URL niet |

## Waarom het ontstaat

De applicatie controleert alleen of iemand is ingelogd (authenticatie) en niet of hij ook bij dit object mag (autorisatie). Het verbergen van een knop in de gebruikersinterface is geen bescherming: de server moet elk verzoek zelf toetsen.

## Maatregelen

1. Deny by default: zonder expliciete regel geen toegang.
2. Autorisatie op de server, bij elk verzoek en op elk object, in één centrale plek (middleware of beleidslaag) zodat een ontwikkelaar hem niet vergeet.
3. Haal objecten op via de combinatie van id en eigenaar: de query bevat de huidige gebruiker.
4. Vertrouw nooit een rol of gebruikers-id die de client meestuurt; haal hem uit de sessie of het gevalideerde token.
5. Onraadbare ID's (UUID's) zijn een extra hindernis, geen vervanging voor een controle.
6. Log geweigerde toegang en bekijk uitschieters, bijvoorbeeld iemand die veel verschillende id's probeert.

Een voorbeeld van een query waarin de eigenaar deel is van de zoekopdracht:

```sql safe
SELECT id, bedrag, status
FROM orders
WHERE id = @order_id
  AND eigenaar_id = @huidige_gebruiker_id;
```

Geeft de query geen rij terug, antwoord dan met `404` of `403`, zonder te verraden of het object bestaat.

## Testen met twee testaccounts

Maak in een testomgeving twee accounts aan, A en B. Haal met account A een eigen object op en probeer dan het object van B.

```bash safe
curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $TOKEN_A" https://test.voorbeeld.nl/api/orders/1001
curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $TOKEN_A" https://test.voorbeeld.nl/api/orders/2001
```

```text output
200
403
```

De eerste order is van A (200), de tweede van B (hoort 403 of 404 te geven). Een `200` op de tweede aanroep is een IDOR. Herhaal dit voor elke methode (GET, PUT, DELETE) en voor beheerroutes met een gewone gebruiker.

> [!WAARSCHUWING] Test alleen applicaties die je beheert of waarvoor je schriftelijke toestemming hebt, en gebruik testaccounts en testgegevens. Het raden van id's van andere echte gebruikers is toegang tot persoonsgegevens.

## Veelvoorkomende fouten

| Fout | Gevolg | Oplossing |
| --- | --- | --- |
| Alleen de UI verbergt functies | Direct aanroepen van de URL werkt | Servercontrole per verzoek |
| Rol uit een verborgen formulierveld of token-claim zonder controle | Gebruiker maakt zichzelf admin | Rol uit de server-side sessie |
| `GET /orders/1042` beveiligd, `DELETE` niet | Verwijderen door een ander | Elke methode in de test opnemen |
| Autorisatie in elke controller apart | Eén vergeten route is een gat | Centrale middleware of beleidslaag |
| `403` op bestaand, `404` op niet-bestaand | Lekt of een object bestaat | Eén antwoordsoort kiezen |

## Controle achteraf

- Een automatische test met twee accounts controleert alle routes met objecten.
- Alle beheerroutes weigeren een gewone gebruiker.
- Geweigerde pogingen staan in het logboek en worden gemonitord.
---
id: ssrf-server-side-request-forgery-beperken
title: Server-side request forgery (SSRF) beperken: allowlist, IP-controle en egress-filtering
category: security
subcategory: Webapplicatiebeveiliging
description: Hoe SSRF werkt (cloud-metadata, interne diensten), maatregelen op applicatie- en netwerkniveau, een Python-controle van de doel-IP's en een veilige test in een lab.
kind: concept
platform: Platformonafhankelijk, Python-voorbeeld
version: Conceptueel; Python 3
difficulty: gevorderd
tech: [HTTP, Python, Firewall]
tags: [ssrf, server-side request forgery, metadata endpoint, 169.254.169.254, imds, imdsv2, interne diensten, allowlist, dns rebinding, redirect, egress filtering, owasp, webhook, url fetch, private ip, link-local]
wp: [P2-K2-W1, P2-K2-W2]
related: [owasp-top-10-basis-beheer, firewall-regelontwerp-default-deny-review, netwerksegmentatie-ontwerp-vlans-zones, idor-broken-access-control-autorisatie-testen, zero-trust-netwerksegmentatie-microsegmentatie, cloud-beveiliging-basis-eerste-controles]
rights: Geen bijzondere licentie
status: practice
errorcodes: []
source: OWASP Cheat Sheet Series, Server-Side Request Forgery Prevention | https://cheatsheetseries.owasp.org/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij SSRF laat een aanvaller de server een verzoek doen naar een bestemming die de aanvaller kiest. Omdat de server vaak meer kan bereiken dan de aanvaller (interne beheerpagina's, databases, de metadata-dienst van een cloudhost), kan zo iets worden bereikt dat van buitenaf is afgeschermd.

## Waar komt het voor?

- Een functie die een URL ophaalt: afbeelding importeren, webhook testen, link-preview, PDF-generatie van een URL.
- Een parameter als `?url=` of `?bron=` die de server zelf ophaalt.
- Een koppeling die een door de gebruiker opgegeven server-URL gebruikt.

## Doelen van een aanvaller

| Doel | Voorbeeld |
| --- | --- |
| Cloud-metadata | `http://169.254.169.254/...` kan tijdelijke inloggegevens van de host bevatten |
| Interne diensten | `http://127.0.0.1:8500/`, `http://intern-admin.voorbeeld.local/` |
| Poortverkenning | Verschil in antwoordtijd of foutmelding verraadt wat intern open staat |
| Andere protocollen | `file://`, `gopher://` als de bibliotheek ze toestaat |

## Maatregelen in de applicatie

1. Sta alleen de schema's `https` (en zo nodig `http`) toe.
2. Gebruik waar mogelijk een allowlist van bestemmingen in plaats van een blokkeerlijst.
3. Los de hostnaam zelf op en controleer dat alle adressen publiek zijn: geen loopback, privé, link-local of gereserveerde bereiken.
4. Verbind met het gecontroleerde IP-adres (om te voorkomen dat DNS tussen controle en gebruik verandert, DNS rebinding).
5. Volg geen omleidingen automatisch, of valideer elke omleiding opnieuw.
6. Beperk grootte en tijdsduur van het antwoord, en geef de ruwe respons niet terug aan de gebruiker.

Een voorbeeld van de IP-controle in Python. Het is een basis; in productie combineer je het met de overige maatregelen.

```python safe
import ipaddress
import socket
from urllib.parse import urlparse

def is_publiek_doel(url):
    onderdelen = urlparse(url)
    if onderdelen.scheme not in ("https", "http") or not onderdelen.hostname:
        return False
    for info in socket.getaddrinfo(onderdelen.hostname, None):
        ip = ipaddress.ip_address(info[4][0])
        if (ip.is_private or ip.is_loopback or ip.is_link_local
                or ip.is_reserved or ip.is_multicast or ip.is_unspecified):
            return False
    return True

print(is_publiek_doel("http://169.254.169.254/latest/meta-data/"))  # False
```

## Maatregelen op netwerkniveau

- Beperk uitgaand verkeer van de applicatieserver tot wat nodig is (egress-filtering), zodat ook een gemiste fout geen interne diensten bereikt.
- Plaats de ophaalfunctie op een aparte host of container in een eigen netwerksegment zonder toegang tot beheernetwerken.
- Bij cloud: schakel de strengere variant van de metadata-dienst in (bij AWS EC2 is dat IMDSv2) en geef de host alleen de rechten die hij nodig heeft.
- Laat interne beheerdiensten niet vertrouwen op het bronadres alleen.

## Veilige test in een lab

Stel dat je eigen testapplicatie op `192.168.56.20` een `url`-parameter ophaalt. Je test dat interne adressen worden geweigerd:

```bash safe
curl -s -o /dev/null -w '%{http_code}\n' 'http://192.168.56.20:8080/preview?url=http://127.0.0.1:22/'
curl -s -o /dev/null -w '%{http_code}\n' 'http://192.168.56.20:8080/preview?url=https://www.example.com/'
```

```text output
400
200
```

De uitvoer is een voorbeeld: een interne bestemming hoort geweigerd te worden (bijvoorbeeld 400 of 403), een toegestane externe bestemming niet. Test ook een hostnaam die naar `127.0.0.1` resolvet en een omleiding naar een intern adres.

> [!WAARSCHUWING] Test alleen applicaties die je zelf beheert of waarvoor je toestemming hebt. Verzoeken naar metadata-adressen van een productie-cloudhost kunnen echte inloggegevens opleveren; gebruik een testomgeving.

## Veelvoorkomende fouten

| Fout | Gevolg | Oplossing |
| --- | --- | --- |
| Alleen de hostnaam controleren, niet het opgeloste IP | Hostnaam die naar `127.0.0.1` wijst, omzeilt de controle | Opgeloste adressen controleren |
| Blokkeerlijst met `localhost` en `127.0.0.1` | Alternatieve notaties (decimaal, IPv6, andere hostnamen) komen erdoor | Allowlist en IP-controle na parsen |
| Omleidingen worden gevolgd | Een publieke URL stuurt door naar een intern adres | Omleidingen uitzetten of opnieuw valideren |
| Respons wordt terug aan de gebruiker getoond | Interne gegevens lekken uit | Niet doorgeven, of alleen een veilig afgeleid resultaat |

## Controle achteraf

- Verzoeken naar loopback, privé- en metadata-adressen worden geweigerd, ook via een omleiding.
- De applicatiehost kan interne beheerdiensten niet bereiken (egress-regels getest).
- Op cloudhosts is de strenge metadata-modus actief en zijn de rechten van de host minimaal.
---
id: cors-configuratie-valkuilen-testen-nginx
title: CORS goed configureren: valkuilen, curl-test en een nginx-allowlist
category: security
subcategory: Webapplicatiebeveiliging
description: Uitleg van same-origin policy en CORS, de gevaarlijke configuraties (alle origins met credentials, blind reflecteren van Origin), een curl-test en een veilige nginx-configuratie met een allowlist.
kind: procedure
platform: Platformonafhankelijk, nginx
version: nginx 1.x
difficulty: gevorderd
tech: [HTTP, nginx, curl]
tags: [cors, cross-origin resource sharing, access-control-allow-origin, access-control-allow-credentials, preflight, options, origin header, same-origin policy, vary origin, map nginx, cors misconfiguratie, null origin, api beveiliging, browser]
wp: [P2-K2-W1, P2-K2-W2]
related: [owasp-top-10-basis-beheer, webserver-security-headers-nginx-apache-instellen, rest-api-headers-auth-curl-postman, csrf-bescherming-tokens-samesite-origin, sessiecookies-beveiligen-secure-httponly-samesite, linux-security-nginx-config-test]
rights: Geen bijzondere licentie
status: practice
errorcodes: [No Access-Control-Allow-Origin header]
source: MDN Web Docs, CORS | https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS | official | niet live gecontroleerd (2026-12)
source: nginx map module documentatie | https://nginx.org/en/docs/http/ngx_http_map_module.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Browsers laten een webpagina van de ene origin (schema, host en poort) standaard geen antwoorden van een andere origin lezen. CORS is het mechanisme waarmee een server uitzonderingen kan toestaan. Een te ruime CORS-instelling opent je API voor elke site die een ingelogde gebruiker bezoekt.

## Wanneer gebruik je dit?

- Een frontend op `https://app.voorbeeld.nl` roept een API op `https://api.voorbeeld.nl` aan.
- Je ziet de browserfout dat er geen `Access-Control-Allow-Origin`-header is.
- Je controleert of een API te ruim is geconfigureerd.

> [!INFO] CORS beschermt geen server: het wordt alleen door browsers afgedwongen. Een script, curl of een andere server negeert het. Het is geen vervanging voor authenticatie en autorisatie.

## De belangrijkste headers

| Header | Betekenis |
| --- | --- |
| `Access-Control-Allow-Origin` | Welke origin het antwoord mag lezen; een specifieke origin of `*` |
| `Access-Control-Allow-Credentials: true` | Staat toe dat cookies of inloggegevens worden meegestuurd |
| `Access-Control-Allow-Methods` / `-Headers` | Toegestane methoden en headers bij een preflight |
| `Vary: Origin` | Zorgt dat caches antwoorden per origin apart bewaren |
| `OPTIONS`-verzoek (preflight) | Browser vraagt vooraf of een niet-eenvoudig verzoek is toegestaan |

## Gevaarlijke patronen

| Patroon | Risico |
| --- | --- |
| De `Origin` van het verzoek ongecontroleerd terugsturen als `Allow-Origin` en tegelijk `Allow-Credentials: true` | Elke site kan ingelogde gegevens van gebruikers lezen |
| `null` als toegestane origin | `null` kan door een sandbox-iframe of lokaal bestand worden opgewekt |
| Wildcard-subdomeinen via een slordige reguliere expressie | `app.voorbeeld.nl.aanvaller.example` komt er ook doorheen |
| `Access-Control-Allow-Origin: *` voor een API met gevoelige gegevens | Browsers staan `*` niet toe in combinatie met credentials, maar de gegevens zijn dan wel voor elke site leesbaar zonder cookies |

## Testen met curl

Stuur een `Origin` van een niet-vertrouwde site mee en kijk of die wordt terugspiegeld.

```bash safe
curl -s -I -H 'Origin: https://onbekend.example' https://api.voorbeeld.nl/gegevens | grep -i '^access-control'
curl -s -I -H 'Origin: https://app.voorbeeld.nl' https://api.voorbeeld.nl/gegevens | grep -i '^access-control'
```

```text output
Access-Control-Allow-Origin: https://app.voorbeeld.nl
Access-Control-Allow-Credentials: true
```

Voor de eerste aanroep (onbekende origin) hoort er geen `Access-Control-Allow-Origin`-regel te komen; de uitvoer hierboven hoort bij de tweede. De waarden zijn een voorbeeld. Test ook een preflight:

```bash safe
curl -s -i -X OPTIONS -H 'Origin: https://app.voorbeeld.nl' -H 'Access-Control-Request-Method: POST' https://api.voorbeeld.nl/gegevens
```

## Veilige nginx-configuratie met allowlist

Een `map` in het `http`-blok zet alleen een waarde voor toegestane origins. Bij een lege waarde stuurt nginx de header niet mee.

```nginx change
map $http_origin $cors_origin {
    default                      "";
    "https://app.voorbeeld.nl"   $http_origin;
    "https://beheer.voorbeeld.nl" $http_origin;
}

server {
    # ...
    add_header Access-Control-Allow-Origin  $cors_origin always;
    add_header Access-Control-Allow-Credentials "true" always;
    add_header Vary Origin always;
}
```

```bash change admin
sudo nginx -t && sudo systemctl reload nginx
```

> [!LET OP] Staat er in een `location` een eigen `add_header`, dan worden de headers van een hoger niveau niet overgenomen (zie het artikel over security headers). Herhaal ze of gebruik een `include`.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Browser meldt geen `Access-Control-Allow-Origin` | Origin staat niet in de lijst, of header ontbreekt op foutantwoord | Origin toevoegen, `always` gebruiken |
| Preflight mislukt | `OPTIONS` wordt niet door de server of proxy afgehandeld | `OPTIONS` expliciet afhandelen met de juiste headers |
| Cache geeft verkeerde origin terug | `Vary: Origin` ontbreekt | Header toevoegen |
| Cookies worden niet meegestuurd | `credentials` ontbreekt in de client of `SameSite` blokkeert | Clientcode en cookie-instellingen controleren |

## Controle achteraf

- Een onbekende origin krijgt geen CORS-headers, een toegestane wel.
- Er staat geen `*` in combinatie met gevoelige gegevens of credentials.
- De allowlist staat in versiebeheer en wordt bij elke nieuwe frontend bewust aangepast.
---
id: nginx-rate-limiting-limit-req-login-api
title: Nginx rate limiting met limit_req en limit_conn voor login en API
category: security
subcategory: Webserver-hardening
description: Aanvragen per IP-adres beperken met limit_req_zone, limit_req en limit_conn in nginx, met testen, 429-antwoord, aandachtspunten achter een proxy en de samenwerking met fail2ban.
kind: procedure
platform: Linux, nginx
version: nginx 1.x
difficulty: gemiddeld
tech: [nginx, curl]
tags: [rate limiting, limit_req, limit_req_zone, limit_conn, burst, nodelay, 429, brute force, login beperken, ddos basis, binary_remote_addr, real_ip, set_real_ip_from, nginx beveiliging, api throttling, aanvragen beperken]
wp: [P2-K2-W1, P2-K2-W2]
related: [linux-security-nginx-config-test, linux-fail2ban-ssh-bescherming, inlogaanvallen-brute-force-spraying-herkennen, webserver-accesslog-aanvallen-analyseren, linux-reverse-proxy-nginx-certbot, fail2ban-eigen-filter-jail-webapplicatie]
rights: nginx is open source
status: practice
errorcodes: [429, 503]
source: nginx ngx_http_limit_req_module documentatie | https://nginx.org/en/docs/http/ngx_http_limit_req_module.html | official | niet live gecontroleerd (2026-12)
source: nginx ngx_http_limit_conn_module documentatie | https://nginx.org/en/docs/http/ngx_http_limit_conn_module.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Rate limiting begrenst hoeveel verzoeken één client in een bepaalde tijd mag doen. Het maakt het raden van wachtwoorden en het leegtrekken van een API trager en beschermt de server tegen eenvoudige overbelasting.

## Wanneer gebruik je dit?

- De loginpagina krijgt veel pogingen (brute force of credential stuffing).
- Een publieke API moet worden beschermd tegen onbedoeld zwaar gebruik.
- Je wilt eenvoudige scanners en scrapers afremmen zonder extra software.

## Configuratie

In het `http`-blok definieer je een zone: de sleutel (het IP-adres van de client), de geheugenomvang en de toegestane snelheid. Daarna pas je de zone toe in een `location`.

```nginx change
http {
    limit_req_zone  $binary_remote_addr zone=login:10m rate=5r/m;
    limit_req_zone  $binary_remote_addr zone=api:10m   rate=10r/s;
    limit_conn_zone $binary_remote_addr zone=perip:10m;

    server {
        location /login {
            limit_req zone=login burst=5 nodelay;
            limit_req_status 429;
            proxy_pass http://127.0.0.1:8080;
        }
        location /api/ {
            limit_req zone=api burst=20 nodelay;
            limit_req_status 429;
            limit_conn perip 20;
            proxy_pass http://127.0.0.1:8080;
        }
    }
}
```

```bash change admin
sudo nginx -t && sudo systemctl reload nginx
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `$binary_remote_addr` | Sleutel: client-IP in compacte vorm |
| `zone=login:10m` | Naam van de zone en het geheugen dat nginx ervoor gebruikt |
| `rate=5r/m` | Gemiddelde toegestane snelheid: 5 verzoeken per minuut (`r/s` voor per seconde) |
| `burst=5` | Hoeveel verzoeken boven de snelheid in een rij mogen wachten of direct door |
| `nodelay` | Verwerk de burst direct in plaats van vertraagd |
| `limit_req_status 429` | Antwoordcode bij overschrijden (standaard 503) |
| `limit_conn perip 20` | Maximum aantal gelijktijdige verbindingen per IP |

## Testen

Een snelle reeks verzoeken naar de loginpagina van je eigen server. Na het opgebruiken van de burst hoort de server `429` te geven.

```bash safe
for i in $(seq 1 10); do curl -s -o /dev/null -w '%{http_code} ' https://www.voorbeeld.nl/login; done; echo
```

```text output
200 200 200 200 200 200 429 429 429 429
```

De reeks is een voorbeeld; het exacte aantal geslaagde verzoeken hangt van `rate` en `burst` af. Controleer ook in het foutlogboek dat de afwijzingen worden vastgelegd (standaard als waarschuwing of fout in `error.log`).

## Achter een proxy of load balancer

> [!LET OP] Staat nginx achter een proxy, CDN of load balancer, dan ziet `$binary_remote_addr` alleen het IP van die proxy. Dan beperk je alle gebruikers als één client. Gebruik de `realip`-module om het echte client-IP uit een header te halen, en vertrouw die header alleen van bekende proxy's.

```nginx change
set_real_ip_from 192.168.56.5;
real_ip_header X-Forwarded-For;
```

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Alle gebruikers krijgen 429 | Proxy-IP is de sleutel | `realip`-module met vertrouwde proxy's |
| Legitieme gebruikers achter dezelfde NAT worden geblokkeerd | Veel gebruikers delen één IP | Ruimere limiet of aanvullende sleutel (bijvoorbeeld accountnaam in de applicatie) |
| Limiet werkt niet | Zone niet in de juiste `location` toegepast | Configuratie met `nginx -T` bekijken |
| `limit_req` heeft geen effect na `rate=1r/m` met grote burst | Burst is te ruim | Burst verkleinen |
| 503 in plaats van 429 | `limit_req_status` niet gezet | `limit_req_status 429;` toevoegen |

## Aanvullende maatregelen

Rate limiting op IP-adres is een grove maatregel. Combineer met accountvergrendeling of vertragingen in de applicatie, en met een tool als fail2ban voor het tijdelijk blokkeren van herhaalde overtreders.

## Controle achteraf

- De limieten blokkeren een testscript maar niet een gewone gebruiker.
- Het logboek bevat de afgewezen verzoeken en wordt periodiek bekeken.
- De limieten zijn met het applicatieteam afgestemd en gedocumenteerd.
---
id: fail2ban-eigen-filter-jail-webapplicatie
title: Fail2ban: een eigen filter en jail schrijven voor een webapplicatie en testen met fail2ban-regex
category: security
subcategory: Linux-hardening
description: Een eigen Fail2ban-filter (failregex) en jail maken voor mislukte logins in een nginx-toegangslogboek, het filter testen met fail2ban-regex, activeren en bans controleren en opheffen.
kind: procedure
platform: Linux, Fail2ban 0.11 of nieuwer, nginx
version: Fail2ban 0.11 en 1.x
difficulty: gevorderd
tech: [Fail2ban, nginx, Linux]
tags: [fail2ban, filter, jail, failregex, ignoreregex, fail2ban-regex, fail2ban-client, maxretry, findtime, bantime, jail.local, filter.d, webapplicatie, login brute force, unbanip, nginx access log, banaction]
wp: [P2-K2-W1, P2-K2-W2]
related: [linux-fail2ban-ssh-bescherming, nginx-rate-limiting-limit-req-login-api, inlogaanvallen-brute-force-spraying-herkennen, webserver-accesslog-aanvallen-analyseren, linux-nftables-iptables-basis, ssh-aanvallen-auth-log-analyseren-linux]
rights: Fail2ban is open source (GPL)
status: practice
errorcodes: []
source: Fail2ban documentatie | https://fail2ban.readthedocs.io/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Fail2ban leest logbestanden, telt mislukte pogingen per IP-adres en blokkeert overtreders tijdelijk via de firewall. De meegeleverde jails dekken veelvoorkomende diensten; voor een eigen webapplicatie schrijf je zelf een filter dat jouw logregel herkent.

## Wanneer gebruik je dit?

- Een eigen applicatie logt mislukte logins als HTTP 401 in het nginx-toegangslogboek.
- Er is geen kant-en-klaar filter voor jouw foutmelding.
- Je wilt eerst veilig testen wat een filter zou vangen voordat het iemand blokkeert.

## Stap 1: de logregel bekijken

Een mislukte login in het standaard nginx-logformaat:

```text output
192.168.56.31 - - [02/Dec/2026:10:15:03 +0100] "POST /login HTTP/1.1" 401 183 "-" "Mozilla/5.0"
```

Het IP-adres staat voorop; daar komt `<HOST>` voor in het filter. Bepaal ook wat een mislukte poging uniek maakt: hier een `POST /login` met status `401`.

## Stap 2: het filter schrijven

Bestand `/etc/fail2ban/filter.d/webapp-login.conf`:

```ini change admin
[Definition]
failregex = ^<HOST> .* "POST /login HTTP/[0-9.]+" 401
ignoreregex =
```

`<HOST>` is een speciale marker van Fail2ban die een IP-adres of hostnaam vangt. Houd de reguliere expressie zo specifiek mogelijk, anders blokkeer je onschuldige gebruikers.

## Stap 3: het filter testen zonder iets te blokkeren

```bash safe admin
sudo fail2ban-regex /var/log/nginx/access.log /etc/fail2ban/filter.d/webapp-login.conf
```

De samenvatting toont het aantal regels, hoeveel er matchten en hoeveel niet. Controleer of het aantal matches overeenkomt met wat je verwacht en of er geen succesvolle logins (200) bij zitten.

```text output
Lines: 12840 lines, 0 ignored, 37 matched, 12803 missed
```

De getallen zijn een voorbeeld.

## Stap 4: de jail maken

Bestand `/etc/fail2ban/jail.d/webapp-login.local`. Pas `ignoreip` aan zodat je eigen beheernetwerk nooit wordt geblokkeerd.

```ini change admin
[webapp-login]
enabled  = true
port     = http,https
filter   = webapp-login
logpath  = /var/log/nginx/access.log
maxretry = 5
findtime = 10m
bantime  = 1h
ignoreip = 127.0.0.1/8 192.168.56.0/24
```

```bash change admin
sudo fail2ban-client reload
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `failregex` | Reguliere expressie die een mislukte poging herkent, met `<HOST>` |
| `maxretry` | Aantal pogingen binnen `findtime` voordat een ban volgt |
| `findtime` | Het tijdvenster waarin pogingen worden geteld |
| `bantime` | Duur van de ban |
| `ignoreip` | Adressen die nooit worden geblokkeerd |
| `banaction` | Welke firewallactie wordt gebruikt (standaard van de distributie; bij nftables-systemen kan een nftables-actie nodig zijn, VERIFIEER) |

## Status en een ban opheffen

```bash safe admin
sudo fail2ban-client status
sudo fail2ban-client status webapp-login
```

```bash change admin
sudo fail2ban-client set webapp-login unbanip 192.168.56.31
```

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `fail2ban-regex` toont 0 matches | Regex past niet bij het logformaat | Logregel vergelijken met `failregex`, spaties en aanhalingstekens controleren |
| Iedereen achter een proxy wordt geblokkeerd | Log bevat het IP van de proxy | Echte client-IP loggen (realip) of de proxy-IP's uitsluiten |
| Jail start niet | Fout in de jailnaam of het filterbestand | `sudo fail2ban-client -t` en de service-log lezen |
| Ban werkt niet | Firewallactie past niet bij je systeem | `banaction` controleren |
| Eigen beheerder geblokkeerd | `ignoreip` ontbreekt | Beheernetwerk toevoegen |

## Controle achteraf

- Een testclient met vijf mislukte logins wordt geblokkeerd en na `unbanip` weer toegelaten.
- Een gewone gebruiker met één typfout heeft geen last.
- De jail staat in de configuratiebeheer en de bantijd is afgestemd met de applicatiebeheerders.
---
id: cloud-beveiliging-basis-eerste-controles
title: Cloudbeveiliging basis: gedeelde verantwoordelijkheid en de eerste tien controles
category: security
subcategory: Cloudbeveiliging
description: Het model van gedeelde verantwoordelijkheid per dienstmodel (IaaS, PaaS, SaaS) en een leverancieronafhankelijke checklist van tien eerste controles voor identiteit, opslag, netwerk, logging en back-up.
kind: concept
platform: Cloud (leverancieronafhankelijk)
version: Conceptueel
difficulty: beginner
tech: [Cloud, IAM, MFA]
tags: [cloud security, cloudbeveiliging, shared responsibility, gedeelde verantwoordelijkheid, iaas, paas, saas, iam, mfa, root account, publieke opslag, public bucket, audit log, security groups, versleuteling, back-up, least privilege, misconfiguratie]
wp: [P2-K2-W1, P2-K2-W2]
related: [identity-access-management-ontwerp-rbac-abac, entra-conditional-access-concept, mfa-authenticatie, cia-triad-least-privilege, ssrf-server-side-request-forgery-beperken, cloud-bestandsdeling-toegang-review, azure-basisbegrippen-resourcegroepen-vm]
rights: Geen bijzondere licentie
status: general
errorcodes: []
source: NCSC (Nationaal Cyber Security Centrum) | https://www.ncsc.nl/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij een cloudleverancier huur je diensten, maar de verantwoordelijkheid voor de beveiliging deel je. De meeste cloudincidenten komen door misconfiguratie aan klantzijde (openbare opslag, te ruime rechten, geen MFA), niet door een aanval op de leverancier zelf. Dit artikel geeft een eenvoudig kader en een checklist.

## Gedeelde verantwoordelijkheid

| Laag | IaaS (virtuele machine) | PaaS (platformdienst) | SaaS (applicatie) |
| --- | --- | --- | --- |
| Fysiek, datacenter, hardware | Leverancier | Leverancier | Leverancier |
| Hypervisor en basisplatform | Leverancier | Leverancier | Leverancier |
| Besturingssysteem en patches | Klant | Leverancier | Leverancier |
| Applicatie en configuratie | Klant | Klant | Leverancier, klant voor instellingen |
| Identiteiten en toegang | Klant | Klant | Klant |
| Gegevens en classificatie | Klant | Klant | Klant |

Identiteit, gegevens en configuratie blijven bij jou, ongeacht het dienstmodel. Lees in het contract en de documentatie van de leverancier de exacte verdeling.

## De eerste tien controles

| Nr | Controle | Waarom |
| --- | --- | --- |
| 1 | Alle beheerders hebben MFA; het hoofdaccount (root/eigenaar) wordt niet dagelijks gebruikt | Een gestolen wachtwoord is dan niet genoeg |
| 2 | Geen toegangssleutels voor het hoofdaccount; sleutels voor automatisering hebben minimale rechten en worden geroteerd | Sleutels in code lekken vaak |
| 3 | Rollen en rechten volgens least privilege; periodieke review van wie wat mag | Rechten groeien ongemerkt |
| 4 | Opslag is standaard privé; publieke toegang alleen met besluit en eigenaar | Openbare opslag is de klassieke datalekbron |
| 5 | Gegevens zijn versleuteld in rust en tijdens transport; sleutelbeheer is geregeld | Beperkt de schade bij verlies of toegang door onbevoegden |
| 6 | Netwerk: default deny, beheerpoorten (SSH, RDP) niet open naar het hele internet | Vermindert aanvalsoppervlak |
| 7 | Auditlog van beheeracties staat aan, wordt bewaard buiten het beheerde account en heeft alarmering | Zonder log geen onderzoek |
| 8 | Back-ups staan in een gescheiden account of regio met aparte rechten en zijn hersteld getest | Ransomware en vergissingen |
| 9 | Patch- en imagebeleid voor virtuele machines en containers | Verouderde software blijft het meest misbruikt |
| 10 | Kosten- en gebruiksalarmen | Plotselinge pieken wijzen op misbruik (bijvoorbeeld cryptomining) |

## Een eenvoudige beoordeling

Neem per controle de status op: voldaan, deels, niet, onbekend. Onbekend telt als niet voldaan tot het is uitgezocht. Begin bij de controles met de grootste schade en de kleinste moeite: MFA en openbare opslag.

Een snelle externe test van een eigen opslag-URL (voorbeeldadres) laat zien of anonieme toegang wordt geweigerd:

```bash safe
curl -s -o /dev/null -w '%{http_code}\n' https://opslag.voorbeeld.example/
```

Een `403` of `404` zonder inhoud is gewenst; een `200` met een lijst of bestanden betekent dat de opslag publiek leesbaar is. Gebruik dit alleen op eigen resources en lees de resultaten naast de configuratie in de portal, want een foutcode alleen is geen bewijs.

## Veelvoorkomende fouten

| Fout | Gevolg | Oplossing |
| --- | --- | --- |
| Alles in één account of abonnement | Eén fout raakt alles | Scheiden per omgeving en doel |
| Toegangssleutels in een repository | Overname van het account | Secrets-beheer, scannen op geheimen, roteren |
| Standaard ruime rechten voor ontwikkelaars | Onnodig grote schade | Rollen per taak, tijdelijke verhoging |
| Logs alleen in het eigen account | Aanvaller wist ze | Log naar een apart account of systeem |
| Aanname dat de leverancier alles doet | Gaten bij configuratie en identiteit | Verantwoordelijkheidsmatrix per dienst |

## Controle achteraf

- Je hebt per cloudomgeving een eigenaar en een lijst met de tien controles en hun status.
- Afwijkingen hebben een actie, een eigenaar en een datum.
- De beoordeling wordt minimaal jaarlijks en na grote wijzigingen herhaald.

> [!INFO] Dit artikel is leverancieronafhankelijk. Voor Microsoft Entra en Conditional Access, zie de aparte artikelen; voor andere leveranciers gebruik je hun eigen beveiligingsdocumentatie en benchmarks.
---
id: trivy-containerimage-kwetsbaarheden-scannen
title: Containerimages scannen op kwetsbaarheden en misconfiguraties met Trivy
category: security
subcategory: Containerbeveiliging
description: Een image, map of Dockerfile scannen met Trivy, de uitvoer (CVE, geïnstalleerde en opgeloste versie, ernst) lezen, filteren op ernst en de scan in een pipeline gebruiken.
kind: procedure
platform: Linux, macOS, Windows (Trivy)
version: Trivy 0.4x of nieuwer; opties kunnen per versie verschillen
difficulty: gemiddeld
tech: [Trivy, Docker, containers]
tags: [trivy, container scan, image scan, cve, kwetsbaarheden, vulnerability scanner, sbom, dockerfile misconfiguratie, trivy image, trivy fs, trivy config, severity, ignore-unfixed, exit-code, ci cd, base image, supply chain]
wp: [P2-K2-W1, P2-K2-W2]
related: [linux-containers-docker-security-hardening, linux-ops-container-image-signature, cve-cvss-kwetsbaarheden-uitleg, patch-prioritering-kev-epss-cvss, vulnerability-management-cyclus, kubernetes-securitycontext-pod-hardening]
rights: Trivy is open source (Apache 2.0)
status: unverified
errorcodes: []
source: Trivy documentatie | https://trivy.dev/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een containerimage bevat een besturingssysteemlaag en bibliotheken met mogelijk bekende kwetsbaarheden. Trivy vergelijkt de inhoud met kwetsbaarhedendatabases en meldt wat verouderd is. Zo ontdek je problemen voordat het image draait.

> [!VERIFIEER] Opties en uitvoerindeling veranderen per Trivy-versie. Controleer ze met `trivy --help` en de documentatie van jouw versie.

## Wanneer gebruik je dit?

- Voor het uitrollen van een image uit eigen of externe bron.
- In een CI/CD-pipeline als poort voor ernstige kwetsbaarheden.
- Bij een nieuw gepubliceerde kwetsbaarheid, om te zien welke van je images getroffen zijn.

## Basisgebruik

Bij de eerste keer haalt Trivy de kwetsbaarhedendatabase op, dus je hebt netwerktoegang nodig.

```bash safe
trivy image nginx:1.27
```

Alleen de ernstige bevindingen, en zonder kwetsbaarheden waarvoor nog geen oplossing bestaat:

```bash safe
trivy image --severity HIGH,CRITICAL --ignore-unfixed nginx:1.27
```

Een map met broncode en afhankelijkheden, of configuratiebestanden zoals een Dockerfile of Kubernetes-manifest:

```bash safe
trivy fs .
trivy config .
```

## Uitvoer lezen

```text output
Library      Vulnerability   Severity   Installed Version   Fixed Version   Title
libssl3      CVE-2026-0001   HIGH       3.0.11-1            3.0.13-1        openssl: voorbeeld
```

De regel is een verzonnen voorbeeld. Per bevinding zie je het pakket, het CVE-nummer, de ernst, de geïnstalleerde en de opgeloste versie. Is de kolom `Fixed Version` leeg, dan is er (nog) geen patch van de leverancier.

## Parameters

| Optie | Betekenis |
| --- | --- |
| `trivy image <image>` | Scan een containerimage |
| `trivy fs <map>` | Scan een lokale map |
| `trivy config <map>` | Controleer configuratie (Dockerfile, IaC) op misconfiguraties |
| `--severity HIGH,CRITICAL` | Alleen deze ernstniveaus tonen |
| `--ignore-unfixed` | Verberg bevindingen zonder beschikbare fix |
| `--exit-code 1` | Geef een foutcode terug als er bevindingen zijn (voor pipelines) |
| `--format json -o bestand` | Uitvoer als JSON naar een bestand |

## In een pipeline

Laat de bouwstap mislukken bij ernstige bevindingen met een oplossing:

```bash safe
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 registry.voorbeeld.nl/web:2026.12
```

Een foutcode ongelijk aan nul breekt de pipeline. Begin met alleen rapporteren en schakel de poort in als de bestaande bevindingen zijn opgelost, anders blokkeer je alle builds.

## Opvolgen van bevindingen

1. Controleer of het kwetsbare onderdeel echt wordt gebruikt en bereikbaar is.
2. Update het basisimage naar een nieuwere tag en bouw opnieuw; veel bevindingen verdwijnen daarmee.
3. Voor een bevinding die je bewust accepteert: leg risico, eigenaar en einddatum vast (zie het artikel over een tijdelijke security-uitzondering).
4. Scan opnieuw na de bouw en bewaar het resultaat bij de release.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Scan faalt bij het ophalen van de database | Geen netwerk of proxy | Proxy instellen of de database vooraf mirroren |
| Veel meldingen in een klein image | Groot basisimage met onnodige pakketten | Een kleiner of onderhouden basisimage kiezen |
| Bevinding verdwijnt niet na bouwen | Gecachte laag met oud pakket | Zonder cache bouwen (`docker build --no-cache`) |
| Pipeline wordt direct geblokkeerd | Poort te streng ingesteld | Eerst rapporteren, daarna aanscherpen |

## Controle achteraf

- Het resultaat van de scan is bij de release opgeslagen.
- Er is geen onbesproken HIGH of CRITICAL met beschikbare fix.
- De basisimages worden periodiek opnieuw gescand, ook als de eigen code niet verandert.
---
id: kubernetes-securitycontext-pod-hardening
title: Kubernetes-pods verharden met securityContext en Pod Security Standards
category: security
subcategory: Containerbeveiliging
description: Een Kubernetes-pod beperken met runAsNonRoot, allowPrivilegeEscalation false, readOnlyRootFilesystem en capabilities drop ALL, en dit afdwingen per namespace met Pod Security-labels.
kind: procedure
platform: Kubernetes 1.25 of nieuwer
version: Kubernetes 1.25+ (Pod Security Admission)
difficulty: gevorderd
tech: [Kubernetes, kubectl, YAML]
tags: [kubernetes security, securitycontext, runasnonroot, allowprivilegeescalation, readonlyrootfilesystem, capabilities drop all, seccomp runtimedefault, pod security standards, pod security admission, restricted, baseline, privileged container, namespace label, kubectl dry-run]
wp: [P2-K2-W1, P2-K2-W2]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-networkpolicy-pod-isolatie, linux-containers-docker-security-hardening, trivy-containerimage-kwetsbaarheden-scannen, linux-capabilities-setcap-getcap-beveiliging, linux-systemd-sandboxing-hardening-directives]
rights: Kubernetes is open source (Apache 2.0)
status: unverified
errorcodes: [violates PodSecurity]
source: Kubernetes documentatie, Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/ | official | niet live gecontroleerd (2026-12)
source: Kubernetes documentatie, Pod Security Standards | https://kubernetes.io/docs/concepts/security/pod-security-standards/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Standaard draait een container vaak als root met meer rechten dan nodig. Met een `securityContext` beperk je wat het proces in de pod mag. Een aanvaller die de applicatie overneemt, heeft dan veel minder mogelijkheden.

> [!VERIFIEER] Veldnamen en ondersteunde functies hangen van je Kubernetes-versie af. Controleer ze met `kubectl explain pod.spec.securityContext` en in de documentatie.

## Wanneer gebruik je dit?

- Je rolt een nieuwe applicatie uit en wilt een veilige basis.
- Een cluster-audit meldt containers die als root of met extra rechten draaien.
- Je wilt per namespace afdwingen dat onveilige pods worden geweigerd.

## Een verharde pod

Een voorbeeld met een image dat als niet-root-gebruiker kan draaien. Schrijf het naar `pod-veilig.yaml`.

```yaml change
apiVersion: v1
kind: Pod
metadata:
  name: web-veilig
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: web
      image: nginxinc/nginx-unprivileged:1.27
      ports:
        - containerPort: 8080
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
      volumeMounts:
        - name: tmp
          mountPath: /tmp
  volumes:
    - name: tmp
      emptyDir: {}
```

| Veld | Doel |
| --- | --- |
| `runAsNonRoot: true` | Kubernetes weigert de container te starten als hij als root draait |
| `runAsUser` | Vaste niet-root gebruiker |
| `seccompProfile: RuntimeDefault` | Beperkt systeemaanroepen met het standaardprofiel van de runtime |
| `allowPrivilegeEscalation: false` | Het proces kan geen extra rechten verkrijgen (bijvoorbeeld via setuid) |
| `readOnlyRootFilesystem: true` | Het hoofdbestandssysteem is alleen-lezen; schrijven kan alleen op expliciet gemounte plekken |
| `capabilities drop ["ALL"]` | Verwijdert alle Linux-capabilities; voeg alleen terug wat nodig is |

Een alleen-lezen bestandssysteem breekt applicaties die ergens schrijven (cache, tijdelijke bestanden). Zoek uit waar, en geef dat pad een `emptyDir` of volume, zoals `/tmp` in het voorbeeld.

## Valideren en uitrollen

Controleer eerst op de server zonder iets aan te maken:

```bash safe
kubectl apply --dry-run=server -f pod-veilig.yaml
```

```bash change
kubectl apply -f pod-veilig.yaml
kubectl get pod web-veilig
kubectl exec web-veilig -- id
```

`id` toont een gebruikers-id ongelijk aan 0 (in het voorbeeld 10001).

## Afdwingen per namespace met Pod Security Admission

Met labels op de namespace weigert het cluster pods die niet aan een profiel voldoen. De profielen `privileged`, `baseline` en `restricted` zijn vastgelegd in de Pod Security Standards; `restricted` is het strengst.

```bash change
kubectl label namespace lab pod-security.kubernetes.io/enforce=restricted
```

Begin bij een bestaand cluster met de standen `warn` en `audit` om te zien wat er zou falen, voordat je `enforce` aanzet:

```bash change
kubectl label namespace lab pod-security.kubernetes.io/warn=restricted pod-security.kubernetes.io/audit=restricted
```

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `container has runAsNonRoot and image will run as root` | Image draait als root | Image met niet-root-gebruiker of `runAsUser` zetten |
| `violates PodSecurity "restricted"` | Pod mist een veld dat `restricted` vereist | Bij de melding horende velden toevoegen |
| Applicatie crasht na `readOnlyRootFilesystem` | Schrijft naar een pad dat niet beschrijfbaar is | Schrijfpad als volume mounten |
| Poort onder 1024 werkt niet | Niet-root mag niet op lage poorten luisteren | Hogere poort gebruiken |
| Bestaande workloads worden geweigerd na `enforce` | Namespace niet voorbereid | Eerst `warn` en `audit` gebruiken |

## Controle achteraf

- Alle containers draaien als niet-root, zonder privilege escalation en zonder overbodige capabilities.
- De namespace heeft een Pod Security-label op het gewenste niveau.
- Uitzonderingen (bijvoorbeeld een container die echt extra rechten nodig heeft) zijn gedocumenteerd, beperkt en eigenaar gedefinieerd.
---
id: caa-records-certificate-transparency-monitoren
title: CAA-records en Certificate Transparency: uitgifte van certificaten voor je domein beheersen en bewaken
category: security
subcategory: PKI en certificaten
description: Met DNS CAA-records bepalen welke CA's certificaten voor je domein mogen uitgeven en met Certificate Transparency-logs (crt.sh) onverwachte certificaten opsporen.
kind: procedure
platform: Platformonafhankelijk (DNS, dig, curl, jq)
version: Conceptueel; CAA volgens RFC 8659
difficulty: gemiddeld
tech: [DNS, dig, curl, jq]
tags: [caa, caa record, certificate transparency, ct log, crt.sh, certificaatuitgifte, rogue certificate, misissued certificate, issue, issuewild, iodef, subdomein ontdekken, dns beveiliging, certificaat monitoring, ca beperken]
wp: [P2-K2-W1, P2-K2-W2]
related: [pki-certificaten-uitleg, linux-certbot-letsencrypt-certificaten, tls-certificaatverlenging-levenscyclus, linux-ops-certificate-expiry-register, emailbeveiliging-spf-dkim-dmarc, linux-dnssec-validation-client]
rights: crt.sh is een publieke dienst van een derde partij; gebruik geen persoonsgegevens in zoekopdrachten
status: practice
errorcodes: []
source: RFC 8659, DNS Certification Authority Authorization (CAA) | https://www.rfc-editor.org/rfc/rfc8659 | official | niet live gecontroleerd (2026-12)
source: crt.sh Certificate Search | https://crt.sh/ | practice | niet live gecontroleerd (2026-12)
---
## Doel

Elke publieke CA kan in principe een certificaat voor elk domein uitgeven na een geslaagde controle. Met een CAA-record in DNS zeg je welke CA's dat voor jouw domein mogen. Certificate Transparency (CT) is het openbare register waarin uitgegeven certificaten worden gelogd, zodat je ongewenste uitgifte kunt zien.

## Wanneer gebruik je dit?

- Je wilt de kans verkleinen dat een andere CA een certificaat voor je domein uitgeeft.
- Je wilt weten welke certificaten er in omloop zijn voor je domein, inclusief subdomeinen waarvan je het bestaan niet kende.
- Je onderzoekt een melding van een verdacht certificaat of phishingdomein.

## CAA-records bekijken

```bash safe
dig CAA voorbeeld.nl +short
```

```text output
0 issue "letsencrypt.org"
0 issuewild ";"
0 iodef "mailto:security@voorbeeld.nl"
```

De uitvoer is een voorbeeld. Een leeg antwoord betekent: geen beperking, elke CA mag.

## CAA-records instellen

Voeg ze toe in je DNS-zone (bij je DNS-provider of in het zonebestand):

```text
voorbeeld.nl.  IN CAA 0 issue "letsencrypt.org"
voorbeeld.nl.  IN CAA 0 issuewild ";"
voorbeeld.nl.  IN CAA 0 iodef "mailto:security@voorbeeld.nl"
```

| Tag | Betekenis |
| --- | --- |
| `issue` | Welke CA gewone certificaten mag uitgeven; `;` (leeg) staat voor geen enkele |
| `issuewild` | Welke CA wildcardcertificaten mag uitgeven |
| `iodef` | Waar een CA een melding kan sturen bij een geweigerde aanvraag |

> [!LET OP] Controleer vóór het instellen welke CA's je daadwerkelijk gebruikt (ook voor subdomeinen en diensten van derden). Een te strikt CAA-record laat een geplande verlenging mislukken. De CA moet de records op het moment van uitgifte raadplegen; bestaande certificaten worden niet ingetrokken.

## Certificate Transparency doorzoeken

Via de website `https://crt.sh/?q=voorbeeld.nl` of op de commandoregel. De JSON-uitvoer bevat per certificaat onder meer de namen.

```bash safe
curl -s 'https://crt.sh/?q=%25.voorbeeld.nl&output=json' | jq -r '.[].name_value' | sort -u
```

Je ziet alle namen waarvoor certificaten zijn uitgegeven, inclusief subdomeinen. Vraag je je af waarom `test-oud.voorbeeld.nl` er staat, dan heb je mogelijk een vergeten systeem gevonden.

> [!INFO] crt.sh is een gratis dienst van een derde partij en kan traag zijn of tijdelijk niet antwoorden. Voor structurele monitoring zijn er diensten die je per e-mail waarschuwen bij nieuwe certificaten voor je domein.

## Wat doe je met een onverwacht certificaat?

1. Controleer wie het certificaat heeft aangevraagd (CA en datum) en of er een bijbehorend systeem is.
2. Vraag de eigenaren van het domein en de afdelingen (marketing, ontwikkelaars) of zij het kennen.
3. Is het onbekend, behandel het als een mogelijk incident: meld het bij de CA voor intrekking en onderzoek hoe de domeincontrole is gehaald (DNS, e-mail, webserver).
4. Pas CAA aan als een niet-gebruikte CA het certificaat heeft uitgegeven.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Verlenging mislukt na CAA | De gebruikte CA staat niet in `issue` | Juiste CA-naam toevoegen (zie de documentatie van de CA) |
| `dig` toont niets | Geen CAA ingesteld of vraag aan de verkeerde zone | Op het juiste (apex)domein vragen |
| CT toont veel certificaten | Verlengingen met korte levensduur geven veel regels | Filter op uitgevers of tijd |
| Wildcardcertificaat toch uitgegeven | `issuewild` ontbreekt (valt terug op `issue`) | `issuewild` expliciet zetten |

## Controle achteraf

- `dig CAA` toont de bedoelde CA's, ook voor belangrijke subdomeinen.
- Een geplande vernieuwing slaagt na de wijziging (test met een proefaanvraag of staging).
- Er is een vast moment (bijvoorbeeld maandelijks) waarop CT wordt bekeken, of een melding bij nieuwe certificaten.
---
id: willekeurige-geheimen-tokens-genereren-linux
title: Willekeurige geheimen, tokens en sleutels veilig genereren op Linux
category: security
subcategory: Cryptografie
description: Cryptografisch veilige willekeurige waarden maken met openssl rand, /dev/urandom en Python secrets, hoeveel lengte nodig is, wat je niet moet gebruiken en hoe je het resultaat veilig opslaat.
kind: command
platform: Linux, macOS (OpenSSL, Python 3)
version: OpenSSL 1.1.1 en 3.x; Python 3.6 of nieuwer
difficulty: beginner
tech: [OpenSSL, Python, Bash]
tags: [willekeurig, random, openssl rand, /dev/urandom, secrets.token_urlsafe, wachtwoord genereren, api sleutel genereren, token genereren, entropie, csprng, base64, hex, $RANDOM, uuid, sleutel opslaan, umask 077]
wp: [P2-K2-W1]
related: [cryptografische-sleutels-levenscyclus, password-hashing-encryptie-symmetrisch-asymmetrisch, wachtwoordrichtlijnen-nist-wachtwoordmanager, hmac-berichtauthenticatie-webhook-verificatie, geheimen-doorgeven-aan-services-opties-systemd-credentials, gelekte-api-sleutel-incidentprocedure]
rights: OpenSSL en Python zijn open source
status: practice
errorcodes: []
source: OpenSSL documentatie, rand | https://www.openssl.org/docs/ | official | niet live gecontroleerd (2026-12)
source: Python documentatie, module secrets | https://docs.python.org/3/library/secrets.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een geheim (API-sleutel, sessietoken, HMAC-sleutel, databasewachtwoord voor een service) is alleen veilig als niemand het kan raden. Dat vraagt om een cryptografisch veilige generator. Dit artikel laat zien welke opdrachten dat zijn, welke je moet vermijden en hoe je het resultaat bewaart.

## Wanneer gebruik je dit?

- Je maakt een nieuw geheim voor een applicatie, webhook of dienstaccount.
- Je moet een lang willekeurig wachtwoord of token genereren voor een systeem dat geen mens intypt.
- Je vervangt een gelekt geheim.

## Commando's

32 willekeurige bytes (256 bit) als base64 of hex:

```bash safe
openssl rand -base64 32
openssl rand -hex 32
```

Rechtstreeks uit de kernel-generator:

```bash safe
head -c 32 /dev/urandom | base64
```

In Python met de module `secrets` (bedoeld voor dit doel):

```bash safe
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

```text output
q3Xk0n8w2oD7vYpLr1sTzHc9aBfEu5Gm6JiNdKt4WxA
```

De uitvoer is een voorbeeld; elke aanroep levert een andere waarde.

## Veilig naar een bestand schrijven

Maak het bestand met strikte rechten, zodat het nooit even leesbaar is voor anderen:

```bash change
umask 077
openssl rand -base64 32 > app-geheim.txt
ls -l app-geheim.txt
```

De rechten horen `-rw-------` te zijn. Zet het geheim in een beheerde opslag of in het configuratiebestand van de dienst, niet in versiebeheer.

## Hoeveel is genoeg?

| Gebruik | Aanbevolen minimum |
| --- | --- |
| API-sleutel, HMAC-sleutel, sessietoken | 32 bytes (256 bit) |
| Eenmalige reset-token | 16 bytes of meer, met korte geldigheid |
| Symmetrische sleutel (AES-256) | 32 bytes |
| Wachtwoord voor een mens | Lang genoeg om te onthouden en niet te raden: een wachtwoordzin of wachtwoordmanager |

## Wat gebruik je niet?

| Niet gebruiken | Waarom |
| --- | --- |
| `$RANDOM` in bash | Klein bereik en niet cryptografisch veilig |
| Tijd, datum of procesnummer als basis | Voorspelbaar |
| `random` in Python of `rand()` in C | Voorspelbaar en niet bedoeld voor geheimen |
| `uuidgen` als geheim | Een UUID is bedoeld als identificatie, niet als geheim |
| Zelfbedachte schema's | Te vaak zwakker dan je denkt |

## Veelvoorkomende fouten

| Fout | Gevolg | Oplossing |
| --- | --- | --- |
| Geheim als argument in een commando (`--password abc`) | Zichtbaar in het procesoverzicht en de shellgeschiedenis | Via stdin, een bestand of een omgeving die niet wordt gelogd |
| Geheim in een ticket, chat of repository | Lek | Direct roteren en opruimen; zie het incidentartikel |
| Dezelfde sleutel voor meerdere doelen | Eén lek raakt alles | Per doel een eigen geheim |
| Geheim nooit geroteerd | Lang geldig na verlies | Rotatieschema en rotatieprocedure |

## Controle achteraf

- Het bestand heeft rechten 600 en de juiste eigenaar.
- Het geheim komt niet voor in geschiedenis (`history`), scripts of logs.
- Er is een beschreven procedure om hem te vervangen zonder uitval.
---
id: geheimen-doorgeven-aan-services-opties-systemd-credentials
title: Geheimen aan een service doorgeven: omgeving, bestand, systemd-credentials en geheimbeheer vergeleken
category: security
subcategory: Geheimenbeheer
description: De opties om een wachtwoord of sleutel aan een dienst te geven vergelijken (omgevingsvariabele, bestand, systemd LoadCredential, secrets-beheer) en aantonen waar een geheim zichtbaar wordt.
kind: reference
platform: Linux (systemd)
version: systemd 247 of nieuwer voor LoadCredential
difficulty: gevorderd
tech: [systemd, Linux]
tags: [secrets management, geheimenbeheer, loadcredential, credentials_directory, omgevingsvariabele, environment, environmentfile, /proc/environ, vault, kms, kubernetes secrets, wachtwoord in config, service secret, systemd credentials, geheim doorgeven, configuratiebestand rechten]
wp: [P2-K2-W1, P2-K2-W2]
related: [linux-process-environment-secret-exposure, linux-security-credential-file-permissions, linux-systemd-sandboxing-hardening-directives, willekeurige-geheimen-tokens-genereren-linux, ansible-vault-geheimen-beheren, gelekte-api-sleutel-incidentprocedure, powershell-secrets-credentials]
rights: systemd is open source (LGPL)
status: unverified
errorcodes: []
source: systemd.exec(5) man-pagina, sectie Credentials | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Een dienst heeft vaak een geheim nodig, zoals een databasewachtwoord. Waar je dat geheim neerzet bepaalt wie het kan zien. Dit artikel vergelijkt de gangbare opties en laat zien hoe je kunt controleren of een geheim ongewenst zichtbaar is.

> [!VERIFIEER] De beschikbaarheid van `LoadCredential` en gerelateerde opties hangt af van je systemd-versie. Controleer met `systemctl --version` en de documentatie van jouw versie.

## Wanneer gebruik je dit?

- Je zet een nieuwe dienst op en kiest hoe het geheim wordt doorgegeven.
- Een audit meldt wachtwoorden in omgevingsvariabelen of configuratiebestanden.
- Je wilt een bestaand geheim veiliger doorgeven zonder de applicatie te herschrijven.

## Opties vergeleken

| Optie | Voordeel | Nadeel |
| --- | --- | --- |
| Commandoregelargument | Eenvoudig | Zichtbaar voor andere gebruikers in het procesoverzicht; staat in logs |
| Omgevingsvariabele (`Environment=`, `EnvironmentFile=`) | Veelgebruikt, makkelijk | Leesbaar via `/proc/<pid>/environ` door de eigenaar en root, erft naar kindprocessen, lekt in crashdumps en `systemctl show` bij `Environment=` |
| Configuratiebestand met rechten 600 | Eenvoudig en bekend | Bestand moet goed beveiligd en uit back-ups en versiebeheer gehouden worden |
| systemd `LoadCredential=` | Bestand wordt per service in een afgeschermde, tijdelijke map beschikbaar gesteld | Applicatie moet een bestand kunnen lezen; vereist een recente systemd |
| Geheimenbeheer (Vault, cloud secret store, KMS) | Centraal, auditlog, rotatie, kortlevende geheimen | Extra infrastructuur en afhankelijkheid |
| Kubernetes Secret | Standaard in het cluster | Standaard alleen base64-gecodeerd, niet versleuteld; versleuteling in rust en RBAC apart inrichten |

## Voorbeeld met systemd LoadCredential

Het geheim staat in een bestand dat alleen root kan lezen:

```bash change admin
sudo install -d -m 700 /etc/app
sudo sh -c 'umask 077; printf "%s" "wachtwoord-voorbeeld" > /etc/app/db-wachtwoord'
```

De service-unit leest het bestand bij het starten en toont het aan de applicatie via een map:

```ini change admin
[Service]
ExecStart=/usr/local/bin/app
LoadCredential=dbwachtwoord:/etc/app/db-wachtwoord
```

Binnen de service wijst de omgevingsvariabele `CREDENTIALS_DIRECTORY` naar een map met het bestand `dbwachtwoord`. De applicatie leest dat bestand in plaats van een omgevingsvariabele.

```bash change admin
sudo systemctl daemon-reload
sudo systemctl restart app.service
```

## Aantonen waar een geheim zichtbaar is

Controleer of het geheim in de unitdefinitie of de omgeving van het proces staat:

```bash safe admin
systemctl show app.service -p Environment
sudo tr '\0' '\n' < /proc/$(systemctl show app.service -p MainPID --value)/environ | grep -i wachtwoord
```

Staat het wachtwoord in een van beide uitvoeren, dan is het niet beschermd tegen iedereen die bij die informatie kan. Zie ook het artikel over omgevingsvariabelen en geheimen.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Dienst kan het bestand niet lezen | Rechten of pad van `LoadCredential` | Pad en rechten controleren; `journalctl -u app.service` lezen |
| Geheim staat in de repository | Configuratie met wachtwoord ingecheckt | Geheim roteren en uit de historie verwijderen |
| Applicatie verwacht een omgevingsvariabele | Geen bestandsondersteuning | Een wrapper of een wijziging in de applicatie; veel software ondersteunt een variabele met een pad naar een bestand |
| Geheim blijft in back-ups | Bestand in een back-upset | Uitsluiten of de back-up versleutelen en beperken |

## Controle achteraf

- Het geheim staat niet in `systemctl show`, de unitbestanden of een omgevingsvariabele van het proces.
- Het bronbestand heeft rechten 600 en de juiste eigenaar.
- Er is een rotatieprocedure en een eigenaar voor elk geheim.
---
id: cron-at-toegang-beperken-cron-allow-deny
title: Cron en at beperken met cron.allow, cron.deny en at.allow
category: security
subcategory: Linux-hardening
description: Bepalen welke gebruikers geplande taken mogen aanmaken met cron.allow en cron.deny, alle crontabs inventariseren en schrijfrechten op cronmappen controleren.
kind: procedure
platform: Linux (Debian/Ubuntu, RHEL-familie)
version: Cron (Vixie-afgeleide); pad van gebruikerscrontabs verschilt per distributie
difficulty: gemiddeld
tech: [cron, Linux]
tags: [cron.allow, cron.deny, at.allow, at.deny, crontab, geplande taken, cron beperken, scheduled tasks, privilege escalation cron, world-writable cron, /etc/cron.d, /var/spool/cron, hardening, crontab inventaris]
wp: [P2-K2-W1, P2-K2-W2]
related: [linux-persistentie-controleren-incident, linux-security-hardening-audit-baseline, hardening-checklist-windows-linux, linux-gebruikers-groepen-sudo, lynis-linux-audit-concept]
rights: Geen bijzondere licentie
status: unverified
errorcodes: [You (gebruiker) are not allowed to use this program (crontab)]
source: crontab(1) en crontab(5) man-pagina's (Linux man-pages) | https://man7.org/linux/man-pages/man1/crontab.1.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Cron en `at` voeren taken uit zonder dat iemand is ingelogd. Een gewone gebruiker met een crontab kan daarmee ook persistentie opbouwen. Door de toegang te beperken tot gebruikers die het nodig hebben, verklein je dat risico.

> [!VERIFIEER] Het standaardgedrag als geen van de bestanden bestaat, en de paden van gebruikerscrontabs, verschillen per distributie. Controleer `man 1 crontab` op jouw systeem.

## Wanneer gebruik je dit?

- Je past een hardeningbaseline toe op een server waar maar enkele accounts geplande taken nodig hebben.
- Een audit meldt dat elke gebruiker `crontab` mag gebruiken.
- Je wilt weten welke taken er voor welk account zijn ingesteld.

## Hoe de bestanden werken

| Situatie | Effect |
| --- | --- |
| `/etc/cron.allow` bestaat | Alleen de daarin vermelde gebruikers mogen `crontab` gebruiken (root altijd) |
| `cron.allow` ontbreekt, `/etc/cron.deny` bestaat | Iedereen mag behalve de vermelde gebruikers |
| Beide ontbreken | Hangt van de distributie af (Debian staat alle gebruikers toe) |

Voor `at` gelden dezelfde regels met `/etc/at.allow` en `/etc/at.deny`. Een allow-lijst is de veiligere keuze: wie niet staat vermeld, mag niet.

## Procedure

Controleer wat er nu staat:

```bash safe admin
ls -l /etc/cron.allow /etc/cron.deny /etc/at.allow /etc/at.deny 2>&1
```

Zet een allow-lijst met de accounts die het echt nodig hebben en beperk de rechten:

```bash change admin
printf '%s\n' root beheer | sudo tee /etc/cron.allow
sudo chown root:root /etc/cron.allow
sudo chmod 600 /etc/cron.allow
```

Voor `at` kun je een lege lijst maken zodat alleen root het mag gebruiken:

```bash change admin
sudo touch /etc/at.allow
sudo chmod 600 /etc/at.allow
```

> [!LET OP] Bestaande crontabs van gebruikers die niet op de lijst staan, blijven bestaan maar worden mogelijk niet meer uitgevoerd of kunnen niet meer worden aangepast. Inventariseer eerst en bespreek met de eigenaren.

## Alle crontabs inventariseren

```bash safe admin
for u in $(cut -d: -f1 /etc/passwd); do sudo crontab -u "$u" -l 2>/dev/null | sed "s/^/$u: /"; done
ls -l /etc/cron.d /etc/cron.daily /etc/cron.hourly /etc/cron.weekly /etc/cron.monthly
```

## Schrijfrechten controleren

Een cronscript dat door iedereen te schrijven is, laat elke gebruiker code als root uitvoeren.

```bash safe admin
sudo find /etc/cron* /var/spool/cron* -xdev -perm -0002 ! -type l -ls 2>/dev/null
sudo find /etc/cron.d /etc/cron.daily /etc/cron.hourly /etc/cron.weekly /etc/cron.monthly -xdev ! -user root -ls 2>/dev/null
```

Elke regel die hier verschijnt, moet je onderzoeken.

## Veelvoorkomende fouten

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `You (gebruiker) are not allowed to use this program (crontab)` | Gebruiker staat niet in `cron.allow` | Toevoegen als hij het nodig heeft |
| Taak draait niet meer na het instellen van de lijst | Account staat niet op de lijst | Account toevoegen of taak als systeemtaak plaatsen |
| Taken in `/etc/cron.d` of systemd-timers worden niet beperkt | Die vallen buiten `cron.allow` | Ook die controleren (rechten, eigenaar) |
| Lijst met verkeerde rechten | Wereldleesbaar of schrijfbaar | Rechten 600 en eigenaar root |

## Controle achteraf

- Een gebruiker buiten de lijst krijgt een weigering bij `crontab -e`.
- Alle bedoelde taken worden nog uitgevoerd (controleer de logs).
- Systeemcron en systemd-timers zijn apart gecontroleerd op eigenaar en rechten.
