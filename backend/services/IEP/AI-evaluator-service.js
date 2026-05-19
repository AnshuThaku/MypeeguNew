const { GoogleGenerativeAI } = require('@google/generative-ai');

class AIEvaluatorService {
    // 🟢 UPDATE: Added mimeType parameter (defaults to PDF)
    async generateIEPAIContent(studentData, pdfBuffer = null, mimeType = "application/pdf") {
        try {
            // 🟢 1. Context & Safety Extraction
            const profile = studentData?.studentProfile || {};
            const studentName = profile.studentName ? profile.studentName.trim() : "the student";
            const studentAge = profile.dob ? (new Date().getFullYear() - new Date(profile.dob).getFullYear()) : "N/A";

            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            
            // 🟢 2. Model Configuration: Gemini 1.5 Series (Natively reads PDFs!)
            const model = genAI.getGenerativeModel({ 
                model: "gemini-flash-latest", // Updated for strict versioning safety
                generationConfig: {
                    responseMimeType: "application/json", 
                    temperature: 0.1 // Low temp for absolute precision and zero hallucination
                }
            });

            // 🟢 3. THE GOD-LEVEL CLINICAL PROMPT
            const prompt = `
            You are a world-class Neurodevelopmental Psychologist and Special Educator. 
            Synthesize a comprehensive Individualized Education Program (IEP) for the student: "${studentName}".

            [SOURCE DATA TO ANALYZE]
            1. Target Student: ${studentName} (Age: ${studentAge})
            2. Clinical/Diagnostic Report: [See the attached PDF document. If no PDF is attached, rely purely on the other data below].
            3. Teacher Classroom Observations: ${JSON.stringify(studentData?.observations || [])}
            4. Skill Baseline (0-7 scale): ${JSON.stringify(studentData?.baseline || {})}
            5. Behavioral Checklist Flags: ${JSON.stringify(studentData?.checklist || [])}

            [CRITICAL DIRECTIVES]
            - IDENTITY: You MUST use the name "${studentName}" in every single goal, summary, and analysis. Never use placeholders.
            - TRIANGULATION: If the Clinical Report diagnoses ADHD, find supporting evidence in the Teacher Observations (e.g., "lack of focus") and link them in your analysis.
            - REAL DATA ONLY: Extract actual IQ scores, percentiles, and exact medical diagnoses from the Clinical Report. Do not guess.
            - SMART GOALS: Write goals that are Highly Specific, Measurable, Achievable, Relevant, and Time-bound (e.g., "Within 3 months...").

            [REQUIRED JSON OUTPUT STRUCTURE]
            Return ONLY valid JSON matching this exact structure:
            {
              "evaluationData": {
                "studentProfile": "Name: ${studentName} | Age: ${studentAge} | Summary: [1-2 line powerful synthesis]",
                "diagnosis": "[Exact medical/clinical diagnosis extracted from the report. If none, state findings based on checklists]",
                "cognitiveStrengths": "[List specific cognitive or academic assets]",
                "strengthsWeaknesses": "Strengths: [list]. Weaknesses: [list].",
                "recommendations": "[List exact accommodations and interventions suggested by the doctor or teacher]"
              },
              "plopAnalysis": {
                "physical": "[Synthesize physical/motor skills based on data]", 
                "social": "[Synthesize social interactions and peer behavior]", 
                "emotional": "[Synthesize emotional regulation and mood]", 
                "cognitive": "[Synthesize academic and IQ data]", 
                "language": "[Synthesize speech, communication, and verbal expression]"
              },
              "aiGeneratedGoals": [
                { "goalType": "ShortTerm", "domain": "Attention & Focus", "goalDescription": "Within 3 months, ${studentName} will..." },
                { "goalType": "LongTerm", "domain": "Attention & Focus", "goalDescription": "Within 1 year, ${studentName} will..." },
                { "goalType": "ShortTerm", "domain": "Social Skills", "goalDescription": "..." },
                { "goalType": "LongTerm", "domain": "Social Skills", "goalDescription": "..." },
                { "goalType": "ShortTerm", "domain": "Emotional Regulation", "goalDescription": "..." },
                { "goalType": "LongTerm", "domain": "Emotional Regulation", "goalDescription": "..." },
                { "goalType": "ShortTerm", "domain": "Academic/Cognitive", "goalDescription": "..." },
                { "goalType": "LongTerm", "domain": "Academic/Cognitive", "goalDescription": "..." }
              ],
              "supportNeeds": {
                "accommodations": {
                  "specialEducationClasses": "(Choose strictly Yes or No based on data)",
                  "behavioralInterventions": "(Choose strictly Yes or No based on data)",
                  "oneOnOneHRT": "(Choose strictly Yes or No based on data)",
                  "focusClasses": "(Choose strictly Yes or No based on data)",
                  "accommodationsInSchool": "(Choose strictly Yes or No based on data)",
                  "assistiveTechnology": "(Choose strictly Yes or No based on data)"
                },
                "transitionPlanning": {
                  "communityExperience": "(Choose strictly Yes or No based on data)",
                  "activitiesOfDailyLiving": "(Choose strictly Yes or No based on data)",
                  "functionalVocationalAssistance": "(Choose strictly Yes or No based on data)"
                },
                "placement": {
                  "individualSessions": "(Choose strictly Yes or No based on data)",
                  "individualSessionCount": "(Choose 1 session, 2 sessions, Daily, or No based on severity)",
                  "groupSessions": "(Choose strictly Yes or No based on data)"
                }
              }
            }`;

            // 🟢 4. PREPARE MULTIMODAL PAYLOAD (Prompt + PDF Document)
            const contentParts = [prompt];
            
            if (pdfBuffer) {
                contentParts.push({
                    inlineData: {
                        data: pdfBuffer.toString("base64"),
                        mimeType: mimeType
                    }
                });
                console.log("🚀 PDF Document successfully attached to Gemini request!");
            }

            // Generate Content (Passing the array of prompt + PDF)
            const result = await model.generateContent(contentParts);
            let textResponse = result.response.text();

            let cleanedResponse = textResponse.trim();
            
            // Step A: Remove Markdown wrappers if AI adds them (```json ... ```)
            if (cleanedResponse.startsWith("```json")) {
                cleanedResponse = cleanedResponse.replace(/^```json/, "");
            }
            if (cleanedResponse.startsWith("```")) {
                cleanedResponse = cleanedResponse.replace(/^```/, "");
            }
            if (cleanedResponse.endsWith("```")) {
                cleanedResponse = cleanedResponse.replace(/```$/, "");
            }
            cleanedResponse = cleanedResponse.trim();

            // Step B: Extract the JSON object using Regex
            const jsonMatch = cleanedResponse.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error("AI did not return a valid JSON object.");
            
            let rawJsonString = jsonMatch[0];

            // Step C: The "Trailing Comma" Killer
            rawJsonString = rawJsonString.replace(/,\s*([}\]])/g, '$1');

            let parsedResult;
            try {
                parsedResult = JSON.parse(rawJsonString);
            } catch (parseError) {
                console.error("❌ JSON Parse Error. Cleaned Output Attempted:", rawJsonString);
                throw new Error("Failed to parse AI response into JSON.");
            }

            // 🟢 6. Aggressive Post-Processing Safety Net
            const genericNamesRegex = new RegExp("the student|the client|Hridhaan", "gi"); 
            
            if (parsedResult.aiGeneratedGoals && Array.isArray(parsedResult.aiGeneratedGoals)) {
                parsedResult.aiGeneratedGoals = parsedResult.aiGeneratedGoals.map(goal => ({
                    ...goal,
                    goalDescription: goal.goalDescription.replace(genericNamesRegex, studentName)
                }));
            }

            return parsedResult; // 👈 Typo fixed here!

        } catch (error) {
            console.error('❌ Critical Error in AI Evaluation Service:', error);
            throw error;
        }
    }
}

module.exports = new AIEvaluatorService();