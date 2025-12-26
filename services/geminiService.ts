import { GoogleGenAI, Type } from "@google/genai";
import { User, Debt, BalanceMap } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface ParsedExpense {
  description: string;
  amount: number;
  payerName: string | null;
  splitDetails: {
    name: string;
    amount?: number;
    share?: string;
  }[];
}

/**
 * Parses a natural language expense string into structured data using the specific
 * "Expense Parser" persona.
 */
export const parseExpenseString = async (
  input: string,
  users: User[]
): Promise<ParsedExpense | null> => {
  const userNames = users.map(u => u.name).join(", ");
  
  const prompt = `
    Role: You are an expense parser; convert natural language inputs like "I paid 500 for lunch with Bob" into structured JSON.
    
    Context:
    The current group members are: ${userNames}.
    Input: "${input}"

    Logic: 
    1. Identify the payer. If "I" or "me" is used, try to infer, otherwise return null if ambiguous.
    2. Identify the total amount.
    3. Identify the description.
    4. Identify involved users and the split strategy.
    5. Default to an "EQUAL" split unless percentages or specific amounts are specified.

    Output: 
    Return ONLY a raw JSON object with keys: payer, amount, description, users, and split_type.
    
    Schema details:
    - payer: string (name from the group) or null
    - amount: number
    - description: string
    - split_type: "EQUAL" | "EXACT" | "PERCENTAGE"
    - users: array of objects { "name": string, "amount"?: number, "percentage"?: number }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            payer: { type: Type.STRING, nullable: true },
            amount: { type: Type.NUMBER },
            description: { type: Type.STRING },
            split_type: { type: Type.STRING, enum: ["EQUAL", "EXACT", "PERCENTAGE"] },
            users: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  amount: { type: Type.NUMBER, nullable: true },
                  percentage: { type: Type.NUMBER, nullable: true }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    
    const rawData = JSON.parse(text);

    // Map the specific AI output format to the app's internal ParsedExpense interface
    return {
        description: rawData.description,
        amount: rawData.amount,
        payerName: rawData.payer,
        splitDetails: rawData.users.map((u: any) => ({
            name: u.name,
            amount: u.amount,
            share: rawData.split_type === 'PERCENTAGE' ? `${u.percentage}%` : undefined
        }))
    };
  } catch (error) {
    console.error("Gemini parsing error:", error);
    return null;
  }
};

/**
 * Simplifies debts using the "Debt Simplifier" persona.
 */
export const simplifyDebtsWithAI = async (
    balances: BalanceMap, 
    users: User[]
): Promise<Debt[]> => {
    // 1. Convert BalanceMap to a list of "Who owes Who" for the prompt context.
    // We'll create a naive list first: anyone with negative balance owes the pot.
    // But to describe it naturally to the AI:
    const debtors = [];
    const creditors = [];

    for (const [userId, amount] of Object.entries(balances)) {
        const user = users.find(u => u.id === userId);
        const name = user ? user.name : userId;
        if (amount < -0.01) debtors.push({ name, amount: Math.abs(amount) });
        if (amount > 0.01) creditors.push({ name, amount: amount });
    }

    // Construct a natural language description of the current financial state
    let stateDescription = "Current Net Balances:\n";
    debtors.forEach(d => stateDescription += `- ${d.name} owes $${d.amount.toFixed(2)}\n`);
    creditors.forEach(c => stateDescription += `- ${c.name} is owed $${c.amount.toFixed(2)}\n`);

    const prompt = `
    Role: You are a debt simplification algorithm; process a list of debts to minimize total transactions.
    
    Input Data:
    ${stateDescription}

    Logic: 
    Treat users as graph nodes to cancel out intermediate debts and calculate the final net flow.
    Match debtors to creditors efficiently to reduce the number of transactions.

    Output: 
    Return ONLY a JSON list of the final required transactions in the format: [{"from": "User Name", "to": "User Name", "amount": number}]
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            from: { type: Type.STRING },
                            to: { type: Type.STRING },
                            amount: { type: Type.NUMBER }
                        }
                    }
                }
            }
        });

        const text = response.text;
        if (!text) return [];

        const rawTransactions = JSON.parse(text);

        // Map names back to IDs
        const transactions: Debt[] = [];
        for (const t of rawTransactions) {
            const fromUser = users.find(u => u.name === t.from);
            const toUser = users.find(u => u.name === t.to);
            
            if (fromUser && toUser) {
                transactions.push({
                    from: fromUser.id,
                    to: toUser.id,
                    amount: t.amount
                });
            }
        }
        return transactions;

    } catch (error) {
        console.error("Gemini debt simplification error:", error);
        return [];
    }
}