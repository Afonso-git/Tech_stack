Model: `llama3` · 14/18 checks passed

| Sample | Expected | Detected | Severity | Result | Time (s) |
| --- | --- | --- | --- | --- | --- |
| sqli_access.log | sql injection | SQL Injection | HIGH | pass | 21.2 |
| sqli_access.log | sql injection | SQL Injection | HIGH | pass | 8.3 |
| sqli_access.log | sql injection | SQL Injection | CRITICAL | pass | 7.0 |
| xss_access.log | cross-site scripting | XSS | HIGH | pass | 13.7 |
| xss_access.log | cross-site scripting | XSS | MEDIUM | pass | 11.7 |
| xss_access.log | cross-site scripting | XSS | HIGH | pass | 13.1 |
| bruteforce_auth.log | brute force | Brute Force | MEDIUM | FAIL | 45.3 |
| bruteforce_auth.log | brute force | Brute Force | MEDIUM | FAIL | 10.7 |
| bruteforce_auth.log | brute force | Brute Force | MEDIUM | FAIL | 13.0 |
| path_traversal_access.log | path traversal | Path Traversal | HIGH | pass | 15.3 |
| path_traversal_access.log | path traversal | Path Traversal | HIGH | pass | 9.7 |
| path_traversal_access.log | path traversal | Path Traversal | MEDIUM | FAIL | 7.5 |
| clean_access.log | none | None | NONE | pass | 16.7 |
| clean_access.log | none | None | NONE | pass | 5.3 |
| clean_access.log | none | None | NONE | pass | 3.8 |
| clean_auth.log | none | None | NONE | pass | 9.9 |
| clean_auth.log | none | None | NONE | pass | 6.2 |
| clean_auth.log | none | None | NONE | pass | 5.5 |
