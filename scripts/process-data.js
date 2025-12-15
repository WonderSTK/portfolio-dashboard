
import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const excelPath = path.resolve(__dirname, '../../React Assignment Historical NAV Report.xlsx');
const outputPath = path.resolve(__dirname, '../src/data/portfolioData.json');

console.log(`Reading Excel from: ${excelPath}`);



try {
    if (!fs.existsSync(excelPath)) {
        console.error(`File not found at: ${excelPath}`);
        process.exit(1);
    }
    console.log("File exists. Reading into memory...");
    const buf = fs.readFileSync(excelPath);
    console.log(`Read ${buf.length} bytes.`);
    
    const workbook = XLSX.read(buf, { type: 'buffer' });
    console.log("Workbook parsed.");
    
    const sheetName = workbook.SheetNames[0];
    console.log(`Sheet Name: ${sheetName}`);
    
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert to JSON
    // Use header: 1 to get raw array of arrays
    const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, dateNF: 'dd-mm-yyyy' }); // ensure dd-mm-yyyy format if date
    
    // Find header row
    const headerRowIndex = rawData.findIndex(row => row && row[0] && row[0].toString().includes('NAV Date'));
    
    if (headerRowIndex === -1) {
        throw new Error("Could not find header row 'NAV Date'");
    }
    
    console.log(`Header found at index ${headerRowIndex}`);
    
    // Extract metadata
    const schemeName = rawData[0] ? rawData[0][0] : "Unknown Scheme";
    const schemeSubtitle = rawData[1] ? rawData[1][0] : "";
    
    const rows = rawData.slice(headerRowIndex + 1);
    
    const processedData = rows.map((row, i) => {
        if (!row || row.length < 2) return null;
        
        const dateStr = row[0]; // expecting dd-mm-yyyy
        const navStr = row[1];
        
        if (!dateStr || !navStr) return null;
        
        // Parse date dd-mm-yyyy -> yyyy-mm-dd
        let isoDate = dateStr;
        if (typeof dateStr === 'string' && dateStr.includes('-')) {
            const parts = dateStr.split('-');
            if (parts.length === 3) {
                 // assume dd-mm-yyyy
                 isoDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
            }
        }
        
        return {
            date: isoDate,
            nav: parseFloat(navStr)
        };
    }).filter(item => item !== null && !isNaN(item.nav));
    
    // Reverse needed? Usually charts want chronological.
    // Excel seems to be descending (24th, 23rd...).
    // Let's sort ascending by date.
    processedData.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    const finalData = {
        meta: {
            scheme: schemeName,
            subtitle: schemeSubtitle
        },
        data: processedData
    };

    console.log(`Processed ${processedData.length} rows.`);
    console.log(`First date: ${processedData[0].date}, Last date: ${processedData[processedData.length-1].date}`);
    
    fs.writeFileSync(outputPath, JSON.stringify(finalData, null, 2));
    console.log(`Data written to: ${outputPath}`);

    
} catch (error) {
    console.error("Error processing excel file:");
    console.error(error.message);
    console.error(error.stack);
}

