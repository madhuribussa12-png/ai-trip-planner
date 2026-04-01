require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// API endpoint for trip planning
app.post('/api/plan-trip', async (req, res) => {
    try {
        const tripData = req.body;
        
        // Validate input data
        if (!tripData.source || !tripData.destination || !tripData.startDate || !tripData.endDate) {
            return res.status(400).json({ error: 'Missing required trip information' });
        }

        // Get the Gemini Pro model
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });

        // Construct the prompt
        const prompt = createPrompt(tripData);

        // Generate content
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Parse the response (assuming it returns JSON)
        let itinerary;
        try {
            itinerary = JSON.parse(text);
        } catch (e) {
            // If not JSON, use the raw text
            itinerary = { details: text };
        }

        res.json({ itinerary });
    } catch (error) {
        console.error('Error generating trip plan:', error);
        res.status(500).json({ error: 'Failed to generate trip plan' });
    }
});

function createPrompt(tripData) {
    return `
    Create a detailed travel itinerary based on the following information:
    
    - Departure from: ${tripData.source}
    - Destination: ${tripData.destination}
    - Travel dates: ${tripData.startDate} to ${tripData.endDate}
    - Travel group type: ${tripData.travelGroupType}
    - Number of travelers: ${tripData.travelers}
    - Budget: ${tripData.currencyType === 'USD' ? '$' + tripData.budgetUSD : '₹' + tripData.budgetINR}
    - Interests: ${tripData.interests}
    - Additional requests: ${tripData.additionalInfo || 'None'}
    
    Please provide a comprehensive day-by-day itinerary including:
    1. Recommended activities based on interests
    2. Estimated costs for each day
    3. Transportation options between locations
    4. Dining recommendations
    5. Accommodation suggestions within budget
    
    Format your response as a JSON object with the following structure:
    {
        "summary": "Brief overview of the trip",
        "days": [
            {
                "date": "YYYY-MM-DD",
                "activities": [
                    {
                        "time": "Morning/Afternoon/Evening",
                        "description": "Activity description",
                        "location": "Specific place",
                        "estimatedCost": "Cost in local currency",
                        "notes": "Any important notes"
                    }
                ],
                "transportation": "Details about getting around",
                "accommodation": "Recommended place to stay"
            }
        ],
        "totalEstimatedCost": "Sum of all estimated costs",
        "travelTips": "Helpful tips for this destination"
    }
    `;
}

// Start the server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});