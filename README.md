# Decentralized-Symptom-Tracker-for-Telemedicine# 🩺 Decentralized Symptom Tracker for Telemedicine

Welcome to a revolutionary Web3 solution for healthcare! This project builds a blockchain-based app on the Stacks network using Clarity smart contracts. It allows users to securely track symptoms, integrate with oracles for real-time data from wearables or external APIs, and receive automated telemedicine advice. By leveraging blockchain, it ensures data immutability, privacy, and incentivizes participation while solving real-world problems like limited access to timely medical advice in remote areas, data silos in healthcare, and privacy concerns in symptom sharing.

This addresses the global challenge of inefficient telemedicine: millions lack quick, reliable advice due to centralized systems prone to breaches and delays. Our decentralized approach uses oracles to pull real-time data (e.g., from health APIs or AI models) and provides tamper-proof symptom histories for better doctor-patient interactions.

## ✨ Features

🛡️ Privacy-focused symptom logging with encrypted hashes  
📊 Real-time integration with oracles for external data (e.g., weather impacts on symptoms or AI-driven advice)  
💡 Automated telemedicine suggestions based on symptom patterns  
👥 Secure sharing of anonymized data with doctors or researchers  
💰 Token rewards for consistent tracking and data contributions  
🚨 Emergency alerts triggered by critical symptom thresholds  
🔍 Verifiable audit trails for medical history  
📱 User-friendly interface for daily inputs and advice queries

## 🛠 How It Works

**For Patients**  
- Register your profile and link wearables via oracle.  
- Log symptoms daily (e.g., headache severity, temperature).  
- Query the oracle for real-time advice (e.g., "Based on your fever and cough, consult a doctor for flu").  
- Earn tokens for streaks and opt-in to share data anonymously.  
- Receive alerts if symptoms indicate urgency.

**For Doctors/Researchers**  
- Verify patient consents and access shared symptom data.  
- Provide verified advice through the system.  
- Analyze aggregated, anonymized datasets for insights.

**Oracle Integration**  
- Uses Stacks-compatible oracles (e.g., inspired by Chainlink) to fetch external data like vital signs from APIs or AI recommendations.  
- Triggers smart contract functions for advice generation and storage.

The app runs on the Stacks blockchain for security and scalability, with Clarity ensuring safe, predictable contract execution.

## 📜 Smart Contracts Overview

This project involves 8 smart contracts written in Clarity, each handling a specific aspect to modularize functionality and enhance security. Here's a breakdown:

1. **UserRegistry.clar**  
   Handles user registration, profile creation, and authentication via STX addresses. Stores basic metadata like age group (anonymized) and consent flags.

2. **SymptomLogger.clar**  
   Allows users to log symptoms with timestamps and hashes for privacy. Supports categories like pain level, duration, and triggers.

3. **OracleIntegrator.clar**  
   Interfaces with external oracles to query real-time data (e.g., weather APIs for allergy correlations or AI health models). Triggers advice generation.

4. **AdviceGenerator.clar**  
   Processes oracle data and symptom logs to generate telemedicine suggestions. Uses predefined rules or oracle-fed AI outputs, storing advice immutably.

5. **DataSharing.clar**  
   Manages consents for sharing anonymized data with doctors or researchers. Enforces access controls and revocation.

6. **TokenRewards.clar**  
   A simple fungible token contract (using SIP-010 standard) to reward users for logging streaks or data contributions. Handles minting and transfers.

7. **EmergencyAlert.clar**  
   Monitors symptom thresholds (e.g., high fever) and triggers on-chain alerts, notifying linked contacts or integrating with off-chain notifications.

8. **AuditTrail.clar**  
   Provides read-only functions to verify histories, including symptom logs, advice received, and data shares. Ensures compliance and transparency.

These contracts interact via public functions (e.g., SymptomLogger calls OracleIntegrator for enhanced logs). Deploy them in sequence starting with UserRegistry, and use cross-contract calls for modularity.