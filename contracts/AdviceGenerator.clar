(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-SYMPTOM-ID u101)
(define-constant ERR-INVALID-ADVICE-ID u102)
(define-constant ERR-INVALID-SEVERITY u103)
(define-constant ERR-INVALID-TIMESTAMP u104)
(define-constant ERR-INVALID-ORACLE u105)
(define-constant ERR-ADVICE-ALREADY-EXISTS u106)
(define-constant ERR-ADVICE-NOT-FOUND u107)
(define-constant ERR-INVALID-RULE-ID u108)
(define-constant ERR-INVALID-DATA-HASH u109)
(define-constant ERR-ORACLE-NOT-VERIFIED u110)
(define-constant ERR-INVALID-CATEGORY u111)
(define-constant ERR-INVALID-DURATION u112)
(define-constant ERR-INVALID-USER u113)
(define-constant ERR-RULE-NOT-FOUND u114)
(define-constant ERR-INVALID-ADVICE-TEXT u115)

(define-data-var oracle-principal (optional principal) none)
(define-data-var rule-counter uint u0)
(define-data-var advice-counter uint u0)

(define-map symptom-rules
  uint
  {
    category: (string-ascii 50),
    severity-threshold: uint,
    duration-threshold: uint,
    advice-text: (string-utf8 200),
    creator: principal,
    timestamp: uint
  }
)

(define-map advice-records
  uint
  {
    user: principal,
    symptom-id: uint,
    advice-text: (string-utf8 200),
    data-hash: (buff 32),
    oracle-data: (buff 64),
    timestamp: uint,
    rule-id: uint,
    severity: uint
  }
)

(define-map user-advice-count
  principal
  uint
)

(define-read-only (get-rule (rule-id uint))
  (map-get? symptom-rules rule-id)
)

(define-read-only (get-advice (advice-id uint))
  (map-get? advice-records advice-id)
)

(define-read-only (get-user-advice-count (user principal))
  (default-to u0 (map-get? user-advice-count user))
)

(define-private (validate-severity (severity uint))
  (if (and (>= severity u0) (<= severity u10))
      (ok true)
      (err ERR-INVALID-SEVERITY))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-oracle (oracle principal))
  (if (is-eq oracle (unwrap! (var-get oracle-principal) (err ERR-ORACLE-NOT-VERIFIED)))
      (ok true)
      (err ERR-INVALID-ORACLE))
)

(define-private (validate-category (category (string-ascii 50)))
  (if (and (> (len category) u0) (<= (len category) u50))
      (ok true)
      (err ERR-INVALID-CATEGORY))
)

(define-private (validate-duration (duration uint))
  (if (> duration u0)
      (ok true)
      (err ERR-INVALID-DURATION))
)

(define-private (validate-data-hash (hash (buff 32)))
  (if (> (len hash) u0)
      (ok true)
      (err ERR-INVALID-DATA-HASH))
)

(define-private (validate-advice-text (text (string-utf8 200)))
  (if (and (> (len text) u0) (<= (len text) u200))
      (ok true)
      (err ERR-INVALID-ADVICE-TEXT))
)

(define-public (set-oracle-principal (oracle principal))
  (begin
    (asserts! (is-none (var-get oracle-principal)) (err ERR-NOT-AUTHORIZED))
    (var-set oracle-principal (some oracle))
    (ok true)
  )
)

(define-public (add-symptom-rule
  (category (string-ascii 50))
  (severity-threshold uint)
  (duration-threshold uint)
  (advice-text (string-utf8 200))
)
  (let ((rule-id (var-get rule-counter)))
    (try! (validate-category category))
    (try! (validate-severity severity-threshold))
    (try! (validate-duration duration-threshold))
    (try! (validate-advice-text advice-text))
    (map-set symptom-rules rule-id
      {
        category: category,
        severity-threshold: severity-threshold,
        duration-threshold: duration-threshold,
        advice-text: advice-text,
        creator: tx-sender,
        timestamp: block-height
      }
    )
    (var-set rule-counter (+ rule-id u1))
    (print { event: "rule-added", id: rule-id })
    (ok rule-id)
  )
)

(define-public (generate-advice
  (user principal)
  (symptom-id uint)
  (severity uint)
  (data-hash (buff 32))
  (oracle-data (buff 64))
  (rule-id uint)
)
  (let (
      (advice-id (var-get advice-counter))
      (rule (map-get? symptom-rules rule-id))
      (current-count (get-user-advice-count user))
    )
    (asserts! (is-some rule) (err ERR-RULE-NOT-FOUND))
    (try! (validate-oracle tx-sender))
    (try! (validate-severity severity))
    (try! (validate-data-hash data-hash))
    (try! (validate-timestamp block-height))
    (map-set advice-records advice-id
      {
        user: user,
        symptom-id: symptom-id,
        advice-text: (get advice-text (unwrap! rule (err ERR-RULE-NOT-FOUND))),
        data-hash: data-hash,
        oracle-data: oracle-data,
        timestamp: block-height,
        rule-id: rule-id,
        severity: severity
      }
    )
    (map-set user-advice-count user (+ current-count u1))
    (var-set advice-counter (+ advice-id u1))
    (print { event: "advice-generated", id: advice-id, user: user })
    (ok advice-id)
  )
)

(define-public (update-advice
  (advice-id uint)
  (new-advice-text (string-utf8 200))
  (new-data-hash (buff 32))
)
  (let ((advice (map-get? advice-records advice-id)))
    (match advice
      a
      (begin
        (asserts! (is-eq (get user a) tx-sender) (err ERR-NOT-AUTHORIZED))
        (try! (validate-advice-text new-advice-text))
        (try! (validate-data-hash new-data-hash))
        (map-set advice-records advice-id
          {
            user: (get user a),
            symptom-id: (get symptom-id a),
            advice-text: new-advice-text,
            data-hash: new-data-hash,
            oracle-data: (get oracle-data a),
            timestamp: block-height,
            rule-id: (get rule-id a),
            severity: (get severity a)
          }
        )
        (print { event: "advice-updated", id: advice-id })
        (ok true)
      )
      (err ERR-ADVICE-NOT-FOUND)
    )
  )
)

(define-public (get-rule-count)
  (ok (var-get rule-counter))
)

(define-public (get-advice-count)
  (ok (var-get advice-counter))
)