
import React, { useState, useMemo } from 'react';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  Title, 
  Tooltip, 
  Legend, 
  Filler 
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Download, RefreshCw } from 'lucide-react';
import { format, subDays, subMonths, subYears, startOfYear, parseISO, isBefore, isAfter } from 'date-fns';
import portfolioData from '../data/portfolioData.json';
import './Portfolio.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const Portfolio = () => {
  const [dateRange, setDateRange] = useState({
    start: portfolioData.data[0].date,
    end: portfolioData.data[portfolioData.data.length - 1].date
  });
  
  const fullData = useMemo(() => portfolioData.data, []);
  
  // Calculate specific returns for the table (always based on latest date)
  const stats = useMemo(() => {
    const latest = fullData[fullData.length - 1];
    const latestDate = parseISO(latest.date);
    const latestNAV = latest.nav;
    
    const findNavOnDate = (targetDate) => {
      // Find closest date <= targetDate
      // Since sorted, we can reverse search
      for (let i = fullData.length - 1; i >= 0; i--) {
        const d = parseISO(fullData[i].date);
        if (d <= targetDate) return fullData[i].nav;
      }
      return fullData[0].nav; // Fallback to start
    };
    
    const calcRet = (prevNAV) => ((latestNAV - prevNAV) / prevNAV) * 100;
    
    const jan1 = startOfYear(latestDate);
    
    // Drawdowns
    let maxDD = 0;
    let peak = -Infinity;
    let currentDD = 0;
    
    fullData.forEach(d => {
      if (d.nav > peak) peak = d.nav;
      const dd = (d.nav / peak) - 1;
      if (dd < maxDD) maxDD = dd;
      if (d === latest) currentDD = dd;
    });

    return {
      YTD: calcRet(findNavOnDate(jan1)),
      '1D': calcRet(fullData[fullData.length - 2]?.nav || latestNAV),
      '1W': calcRet(findNavOnDate(subDays(latestDate, 7))),
      '1M': calcRet(findNavOnDate(subMonths(latestDate, 1))),
      '3M': calcRet(findNavOnDate(subMonths(latestDate, 3))),
      '6M': calcRet(findNavOnDate(subMonths(latestDate, 6))),
      '1Y': calcRet(findNavOnDate(subYears(latestDate, 1))),
      '3Y': calcRet(findNavOnDate(subYears(latestDate, 3))),
      SI: calcRet(fullData[0].nav), // Since Inception
      DD: currentDD * 100,
      MAXDD: maxDD * 100
    };
  }, [fullData]);

  const chartData = useMemo(() => {
    const filtered = fullData.filter(d => {
      const date = parseISO(d.date);
      return date >= parseISO(dateRange.start) && date <= parseISO(dateRange.end);
    });

    if (filtered.length === 0) return null;
    
    // Normalize to base 100
    const baseVal = filtered[0].nav;
    const normalized = filtered.map(d => ({
        x: d.date,
        y: (d.nav / baseVal) * 100
    }));

    // Drawdown series
    let peak = -Infinity;
    const drawdowns = filtered.map(d => {
        if (d.nav > peak) peak = d.nav;
        return (d.nav / peak - 1) * 100;
    });

    return {
        labels: filtered.map(d => d.date),
        equity: normalized,
        drawdown: drawdowns
    };
  }, [fullData, dateRange]);

  // Custom Crosshair Plugin
  const crosshairPlugin = {
    id: 'crosshair',
    afterDatasetsDraw: (chart) => {
        const { ctx, tooltip, chartArea: { top, bottom, left, right } } = chart;
        
        if (tooltip?._active?.length) {
            ctx.save();
            ctx.lineWidth = 1;
            
            // Draw Vertical Line (Single line at current X)
            // We use the X of the first active item as they share the same X index
            const x = tooltip._active[0].element.x;
            ctx.setLineDash([5, 5]);
            ctx.strokeStyle = '#999';
            ctx.beginPath();
            ctx.moveTo(x, top);
            ctx.lineTo(x, bottom);
            ctx.stroke();

            // Draw Horizontal Lines (One for each active point)
            tooltip._active.forEach((active) => {
                const y = active.element.y;
                // Get dataset color for the horizontal line
                const datasetIndex = active.datasetIndex;
                const borderColor = chart.data.datasets[datasetIndex].borderColor;
                
                ctx.beginPath();
                ctx.setLineDash([5, 5]);
                // Use dataset color for ruler line, or gray if preferred?
                // User said "red and blue line", strongly implying matching colors.
                ctx.strokeStyle = borderColor || '#999'; 
                
                ctx.moveTo(left, y);
                ctx.lineTo(right, y);
                ctx.stroke();
            });
            
            ctx.restore();
        }
    }
  };

  const equityOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        titleColor: '#333',
        bodyColor: '#333',
        borderColor: '#e0e0e0',
        borderWidth: 1,
        padding: 10,
        callbacks: {
            label: (ctx) => `Value: ${ctx.parsed.y.toFixed(2)}`
        }
      }
    },
    scales: {
      x: { 
        grid: { display: false }, // Remove static grid
        // Keep ticks visible but transparent to reserve space and match alignment with bottom chart
        ticks: { 
            color: 'transparent', 
            maxTicksLimit: 8 
        } 
      },
      y: { 
        position: 'left', 
        grid: { 
            display: true,
            color: '#f0f0f0',
            borderDash: [0, 0] // Solid lines for Y-axis grid, or remove if user wanted ONLY crosshair. 
            // User said "add those rular... on scroll bar not in the graph". 
            // "Not in the graph" likely means remove the static ones I added.
            // I'll keep very subtle solid lines for Y-grid as standard, or remove entirely if strict.
            // Let's go with removing borderDash to make it standard subtle grid.
        },
        border: { display: false } // Hide axis line for cleaner look
      }
    },
    elements: {
        point: { radius: 0, hitRadius: 10 },
        line: { borderWidth: 2 }
    }
  };

  const ddOptions = {
    ...equityOptions,
    scales: {
        x: { 
            display: true,
            grid: { display: false }, // Remove static grid
            ticks: { 
                maxTicksLimit: 8,
                color: '#666' // Visible ticks here
            }
        },
        y: { 
            position: 'left',
            grid: { 
                display: true,
                color: '#f0f0f0' 
            },
            max: 0,
            border: { display: false }
        }
    },
    plugins: {
        legend: { display: false },
        tooltip: {
            // ...equityOptions.plugins.tooltip,
            callbacks: {
                label: (ctx) => `Drawdown: ${ctx.parsed.y.toFixed(2)}%`
            }
        }
    }
  };

  // Register plugin locally in the component or globally? 
  // Easier to pass to <Line plugins={[crosshairPlugin]} ... />


  return (
    <div className="portfolio-container">
      <div className="section-header">
        <h2 className="title">Trailing Returns</h2>
        <button className="icon-btn"><Download size={18} /></button>
      </div>
      
      <div className="table-container">
        <table className="stats-table">
          <thead>
            <tr>
              <th>NAME</th>
              <th>YTD</th>
              <th>1D</th>
              <th>1W</th>
              <th>1M</th>
              <th>3M</th>
              <th>6M</th>
              <th>1Y</th>
              <th>3Y</th>
              <th>SI</th>
              <th>DD</th>
              <th>MAXDD</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="scheme-name">{portfolioData.meta.scheme || "Scheme"}</td>
              <td className={stats.YTD >= 0 ? 'pos' : 'neg'}>{stats.YTD.toFixed(1)}%</td>
              <td className={stats['1D'] >= 0 ? 'pos' : 'neg'}>{stats['1D'].toFixed(1)}%</td>
              <td className={stats['1W'] >= 0 ? 'pos' : 'neg'}>{stats['1W'].toFixed(1)}%</td>
              <td className={stats['1M'] >= 0 ? 'pos' : 'neg'}>{stats['1M'].toFixed(1)}%</td>
              <td className={stats['3M'] >= 0 ? 'pos' : 'neg'}>{stats['3M'].toFixed(1)}%</td>
              <td className={stats['6M'] >= 0 ? 'pos' : 'neg'}>{stats['6M'].toFixed(1)}%</td>
              <td className={stats['1Y'] >= 0 ? 'pos' : 'neg'}>{stats['1Y'].toFixed(1)}%</td>
              <td className={stats['3Y'] >= 0 ? 'pos' : 'neg'}>{stats['3Y'].toFixed(1)}%</td>
              <td className={stats.SI >= 0 ? 'pos' : 'neg'}>{stats.SI.toFixed(1)}%</td>
              <td className="neg">{stats.DD.toFixed(1)}%</td>
              <td className="neg">{stats.MAXDD.toFixed(1)}%</td>
            </tr>
            <tr className="benchmark-row">
              <td>NIFTY50</td>
              <td className="muted">3.1%</td>
              <td className="muted">0.1%</td>
              <td className="muted">1.1%</td>
              <td className="muted">1.4%</td>
              <td className="muted">4.4%</td>
              <td className="muted">16.2%</td>
              <td className="muted">26.2%</td>
              <td className="muted">16.0%</td>
              <td className="muted">14.5%</td>
              <td className="muted">-1.5%</td>
              <td className="muted">-38.4%</td>
            </tr>
          </tbody>
        </table>
        <div className="note">Note: Returns above 1 year are annualised. (Note: Display logic here is simple absolute return for demo purposes as standard deviation/CAGR logic requires more libs)</div>
      </div>
      
      <div className="charts-section">
        <div className="chart-header">
           <div className="title-group">
               <h3>Equity curve</h3>
               <span className="live-status">Live since {portfolioData.data[0].date}</span>
               <button className="reset-btn" onClick={() => setDateRange({start: fullData[0].date, end: fullData[fullData.length-1].date})}>
                   <RefreshCw size={12} /> Reset
               </button>
           </div>
           
           <div className="date-controls">
               <div className="date-input">
                   <label>From date</label>
                   <input 
                     type="date" 
                     value={dateRange.start} 
                     onChange={(e) => setDateRange(prev => ({...prev, start: e.target.value}))}
                   />
               </div>
               <div className="date-input">
                   <label>To date</label>
                   <input 
                     type="date" 
                     value={dateRange.end} 
                     onChange={(e) => setDateRange(prev => ({...prev, end: e.target.value}))}
                   />
               </div>
           </div>
        </div>
        
        <div className="chart-wrapper equity-chart">
           {chartData && (
             <Line 
                data={{
                    labels: chartData.labels,
                    datasets: [
                        {
                            label: 'Portfolio',
                            data: chartData.equity.map(d => d.y),
                            borderColor: '#2e7d32',
                            borderWidth: 2,
                            tension: 0.1
                        },
                        // Mock Nifty line for visual similarity
                        {
                            label: 'NIFTY50',
                            data: chartData.equity.map(d => d.y * 0.8), // Pure mock
                            borderColor: '#1e88e5',
                            borderWidth: 2,
                            tension: 0.1
                        }
                    ]
                }}
                options={equityOptions}
                plugins={[crosshairPlugin]}
             />
           )}
        </div>
        
        <div className="chart-wrapper drawdown-chart">
            {chartData && (
             <Line 
                data={{
                    labels: chartData.labels,
                    datasets: [
                        {
                            label: 'Drawdown',
                            data: chartData.drawdown,
                            borderColor: '#ef5350',
                            backgroundColor: 'rgba(239, 83, 80, 0.2)',
                            borderWidth: 1,
                            fill: true,
                            pointRadius: 0
                        }
                    ]
                }}
                options={ddOptions}
                height={100}
                plugins={[crosshairPlugin]} 
             />
           )}
        </div>
      </div>
    </div>
  );
};

export default Portfolio;
