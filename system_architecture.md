# AI-Powered English Learning Platform Architecture (Microservices)

This document contains the system architecture diagrams and process flows for the AI-Powered English Learning Platform, newly updated to utilize a **Microservices Architecture** centered around an **API Gateway** and utilizing **100% Free-Tier friendly services**.

## 1. Deployment Architecture Diagram
This diagram outlines the high-level deployment architecture, illustrating the API Gateway routing traffic to individual microservices, and asynchronous communication via a Message Broker.

```mermaid
graph TD
    %% Color codes
    classDef frontend fill:#bfdbfe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef gateway fill:#fbcfe8,stroke:#db2777,stroke-width:2px,color:#831843;
    classDef microservice fill:#e9d5ff,stroke:#9333ea,stroke-width:2px,color:#581c87;
    classDef database fill:#bbf7d0,stroke:#16a34a,stroke-width:2px,color:#14532d;
    classDef ai fill:#ffedd5,stroke:#ea580c,stroke-width:2px,color:#7c2d12;
    classDef storage fill:#fef08a,stroke:#ca8a04,stroke-width:2px,color:#713f12;
    classDef cache fill:#fecaca,stroke:#dc2626,stroke-width:2px,color:#7f1d1d;
    classDef users fill:#f1f5f9,stroke:#475569,stroke-width:2px,color:#0f172a;

    U((👤 Users)):::users

    subgraph "Vercel (Frontend Hosting - Free Tier)"
        FE["💻 Frontend (Next.js)<br/>TypeScript, TailwindCSS<br/>Shadcn UI, Zustand, React Query"]:::frontend
    end

    subgraph "Railway / Render (Backend Infrastructure)"
        Gateway["🚪 API Gateway (NestJS)"]:::gateway
        
        AuthSvc["🔐 Auth Service"]:::microservice
        UploadSvc["☁️ Upload Service"]:::microservice
        AISvc["🧠 AI Service"]:::microservice
        LearnSvc["📚 Learning Service"]:::microservice
        
        Broker["⚡ Message Broker<br/>(Upstash Redis)"]:::cache
    end
    
    subgraph "Data & Storage (Free Tier Stack)"
        DB[("🗄️ PostgreSQL<br/>(Aiven / Neon)")]:::database
        Cache[("⚡ Redis Cache<br/>(Upstash)")]:::cache
        S3[("🪣 Object Storage<br/>(Cloudflare R2)")]:::storage
    end

    subgraph "AI Services"
        Gemini{"🧠 Google Gemini API<br/>(Vision + Text)"}:::ai
    end

    U -->|"HTTPS"| FE
    FE -->|"REST API"| Gateway
    
    Gateway -->|"Route"| AuthSvc
    Gateway -->|"Route"| UploadSvc
    Gateway -->|"Route"| LearnSvc
    
    UploadSvc & LearnSvc <-->|"Pub/Sub"| Broker
    Broker <-->|"Events"| AISvc
    
    LearnSvc & AuthSvc -->|"Read / Write"| DB
    LearnSvc & AuthSvc -->|"Cache"| Cache
    UploadSvc -->|"S3-compatible API"| S3
    AISvc -->|"Analyze Content"| Gemini
```

---

## 2. Image Analysis Flow
The step-by-step process of handling image uploads via the API Gateway, publishing events to the Broker, and extracting vocabulary using Gemini Vision.

```mermaid
graph TD
    classDef frontend fill:#bfdbfe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef gateway fill:#fbcfe8,stroke:#db2777,stroke-width:2px,color:#831843;
    classDef microservice fill:#e9d5ff,stroke:#9333ea,stroke-width:2px,color:#581c87;
    classDef database fill:#bbf7d0,stroke:#16a34a,stroke-width:2px,color:#14532d;
    classDef ai fill:#ffedd5,stroke:#ea580c,stroke-width:2px,color:#7c2d12;
    classDef storage fill:#fef08a,stroke:#ca8a04,stroke-width:2px,color:#713f12;
    classDef users fill:#f1f5f9,stroke:#475569,stroke-width:2px,color:#0f172a;

    U((👤 User uploads image)):::users
    FE["💻 Frontend"]:::frontend
    Gateway["🚪 API Gateway"]:::gateway
    UploadSvc["☁️ Upload Service"]:::microservice
    Store[("🪣 Store image in Cloudflare R2")]:::storage
    Broker["⚡ Event: FileUploaded"]:::microservice
    AISvc["🧠 AI Service"]:::microservice
    Gemini["🧠 Gemini Vision API"]:::ai
    LearnSvc["📚 Learning Service"]:::microservice
    DB[("🗄️ Save to Database")]:::database
    Return((✅ Return Result)):::users

    U --> FE
    FE --> Gateway
    Gateway --> UploadSvc
    UploadSvc --> Store
    UploadSvc -->|"Publish"| Broker
    Broker -->|"Consume"| AISvc
    AISvc -->|"Analyze"| Gemini
    Gemini -->|"Vocab Data"| AISvc
    AISvc -->|"RPC/Event"| LearnSvc
    LearnSvc --> DB
    LearnSvc -.->|"Response/WebSocket"| Gateway
    Gateway -.-> FE
    FE -.-> Return
```

---

## 3. Document Analysis Flow
The flow for extracting text and learning material from PDF, DOCX, and PPTX documents using event-driven microservices.

```mermaid
graph TD
    classDef frontend fill:#bfdbfe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef gateway fill:#fbcfe8,stroke:#db2777,stroke-width:2px,color:#831843;
    classDef microservice fill:#e9d5ff,stroke:#9333ea,stroke-width:2px,color:#581c87;
    classDef database fill:#bbf7d0,stroke:#16a34a,stroke-width:2px,color:#14532d;
    classDef ai fill:#ffedd5,stroke:#ea580c,stroke-width:2px,color:#7c2d12;
    classDef users fill:#f1f5f9,stroke:#475569,stroke-width:2px,color:#0f172a;

    U((👤 User uploads PDF/DOCX)):::users
    FE["💻 Frontend"]:::frontend
    Gateway["🚪 API Gateway"]:::gateway
    UploadSvc["☁️ Upload Service"]:::microservice
    Extract["📄 Extract Text"]:::microservice
    Broker["⚡ Event: TextExtracted"]:::microservice
    AISvc["🧠 AI Service"]:::microservice
    Gemini["🧠 Gemini Text API"]:::ai
    LearnSvc["📚 Learning Service"]:::microservice
    DB[("🗄️ Save to Database")]:::database
    Return((✅ Return Result)):::users

    U --> FE
    FE --> Gateway
    Gateway --> UploadSvc
    UploadSvc --> Extract
    Extract -->|"Publish"| Broker
    Broker -->|"Consume"| AISvc
    AISvc -->|"Analyze"| Gemini
    Gemini -->|"Vocab Data"| AISvc
    AISvc -->|"RPC/Event"| LearnSvc
    LearnSvc --> DB
    LearnSvc -.->|"Response/WebSocket"| Gateway
    Gateway -.-> FE
    FE -.-> Return
```

---

## 4. Vocabulary Learning Flow
The user journey from discovering new vocabulary to mastering it via spaced repetition.

```mermaid
graph LR
    classDef default fill:#f8fafc,stroke:#cbd5e1,stroke-width:2px,color:#1e293b;
    classDef process fill:#bfdbfe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef schedule fill:#fef08a,stroke:#ca8a04,stroke-width:2px,color:#713f12;

    Vocab["📚 Vocabulary"]:::process
    FC["📇 Flashcard"]:::process
    Quiz["❓ Quiz"]:::process
    Prog["📈 Progress Tracking"]:::process
    SR["🔄 Spaced Repetition"]:::process

    Vocab --> FC
    FC --> Quiz
    Quiz --> Prog
    Prog --> SR

    subgraph "📅 Review Schedule"
        D1((Day 1)):::schedule
        D3((Day 3)):::schedule
        D7((Day 7)):::schedule
        D15((Day 15)):::schedule
        D30((Day 30)):::schedule
    end

    SR -.->|"Schedules"| D1
    D1 -.-> D3
    D3 -.-> D7
    D7 -.-> D15
    D15 -.-> D30
    D30 -.->|"Loops back"| SR
```

---

## 5. ERD Database Diagram
The logical entity-relationship model. In a strict microservices environment, these tables are logically or physically isolated per service (e.g., `users` in Auth DB, `vocabularies` in Learning DB).

```mermaid
erDiagram
    users {
        uuid id PK
        string email
        string password_hash
        string full_name
        string role
        timestamp created_at
    }
    
    topics {
        uuid id PK
        uuid user_id FK
        string title
        string description
        timestamp created_at
    }
    
    uploaded_files {
        uuid id PK
        uuid user_id FK
        string file_name
        string file_url
        string file_type
        timestamp uploaded_at
    }
    
    analysis_results {
        uuid id PK
        uuid file_id FK
        jsonb raw_gemini_response
        string status
        timestamp processed_at
    }

    vocabularies {
        uuid id PK
        uuid topic_id FK
        uuid file_id FK
        string word
        string ipa
        string stress
        string part_of_speech
        string vietnamese_meaning
        string example_sentence
        string cefr_level
        timestamp created_at
    }

    flashcards {
        uuid id PK
        uuid vocabulary_id FK
        string front_content
        string back_content
        timestamp created_at
    }

    learning_progress {
        uuid id PK
        uuid user_id FK
        uuid vocabulary_id FK
        int repetition_level
        float ease_factor
        int interval_days
        timestamp next_review_date
        timestamp last_reviewed_at
    }

    quizzes {
        uuid id PK
        uuid user_id FK
        uuid topic_id FK
        int score
        int total_questions
        timestamp taken_at
    }

    quiz_questions {
        uuid id PK
        uuid quiz_id FK
        uuid vocabulary_id FK
        string question_type
        string question_text
        jsonb options
        string correct_answer
    }

    quiz_answers {
        uuid id PK
        uuid quiz_id FK
        uuid question_id FK
        string user_answer
        boolean is_correct
    }

    notifications {
        uuid id PK
        uuid user_id FK
        string title
        string content
        boolean is_read
        timestamp created_at
    }

    %% Relationships
    users ||--o{ topics : "creates"
    users ||--o{ uploaded_files : "uploads"
    users ||--o{ learning_progress : "tracks"
    users ||--o{ quizzes : "takes"
    users ||--o{ notifications : "receives"

    uploaded_files ||--o| analysis_results : "generates"
    uploaded_files ||--o{ vocabularies : "extracts"
    
    topics ||--o{ vocabularies : "contains"
    
    vocabularies ||--o| flashcards : "has"
    vocabularies ||--o{ learning_progress : "tracked_in"
    vocabularies ||--o{ quiz_questions : "tested_in"

    quizzes ||--o{ quiz_questions : "contains"
    quizzes ||--o{ quiz_answers : "has"
    
    quiz_questions ||--o{ quiz_answers : "answered_in"
```

---

## 6. Microservices Architecture Diagram
This outlines the independent backend services communicating asynchronously via the Message Broker, and externally exposed via the API Gateway.

```mermaid
graph TD
    classDef gateway fill:#fbcfe8,stroke:#db2777,stroke-width:2px,color:#831843;
    classDef microservice fill:#e9d5ff,stroke:#9333ea,stroke-width:2px,color:#581c87;
    classDef broker fill:#fecaca,stroke:#dc2626,stroke-width:2px,color:#7f1d1d;

    Gateway["🚪 API Gateway<br/>(Rate Limiting, Auth Check, Routing)"]:::gateway
    Broker["⚡ Message Broker<br/>(Upstash Redis / RabbitMQ)"]:::broker

    AuthSvc["🔐 Auth Service<br/>(Users, JWT, OAuth)"]:::microservice
    UploadSvc["☁️ Upload Service<br/>(Cloudflare R2, File Parsing)"]:::microservice
    AISvc["🧠 AI Service<br/>(Gemini Vision/Text)"]:::microservice
    LearnSvc["📚 Learning Service<br/>(Vocab, Topics, Flashcards)"]:::microservice
    QuizSvc["❓ Quiz Service<br/>(Questions, Scoring)"]:::microservice
    SRSvc["🔄 Spaced Repetition Service<br/>(SM-2 Algorithm, Schedules)"]:::microservice
    NotifSvc["🔔 Notification Service<br/>(Emails, Push)"]:::microservice

    Gateway -->|"Route"| AuthSvc
    Gateway -->|"Route"| UploadSvc
    Gateway -->|"Route"| LearnSvc
    Gateway -->|"Route"| QuizSvc

    AuthSvc <-->|"Events"| Broker
    UploadSvc <-->|"Events"| Broker
    AISvc <-->|"Events"| Broker
    LearnSvc <-->|"Events"| Broker
    QuizSvc <-->|"Events"| Broker
    SRSvc <-->|"Events"| Broker
    
    Broker -->|"Triggers"| NotifSvc
```
