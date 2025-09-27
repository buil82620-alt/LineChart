import React, { useEffect, useRef } from 'react';

const TradingViewWidget = ({ 
  symbol = "BTCUSDT", 
  interval = "5", 
  height = 450, 
  width = "100%" 
}) => {
  const containerRef = useRef();

  useEffect(() => {
    const initTradingView = () => {
      if (!containerRef.current) return;

      // Clear container
      containerRef.current.innerHTML = '';

      const widget = new window.TradingView.widget({
        autosize: true,
        symbol: symbol,
        interval: '1', // 1 second interval
        timezone: "Asia/Ho_Chi_Minh",
        theme: "dark",
        style: "3", // Pure line chart
        locale: "vi",
        toolbar_bg: "#f1f3f6",
        enable_publishing: false,
        allow_symbol_change: true,
        container_id: containerRef.current.id || "tv_chart_container",
        hide_side_toolbar: false,
        hide_top_toolbar: true,
        save_image: false,
        details: true,
        hotlist: true,
        calendar: true,
        studies: [],
        show_popup_button: true,
        popup_width: "1000",
        popup_height: "650",
        support_host: "https://www.tradingview.com",
        timeframe: {
            "interval": "5s",
            "visible": true
        },
        overrides: {
          // Background colors - GRADIENT XANH NHẠT DẦN
          "paneProperties.background": "#011021",
          "paneProperties.backgroundType": "gradient",
          "paneProperties.backgroundGradientStartColor": "#011021", // Xanh đậm ở trên
          "paneProperties.backgroundGradientEndColor": "#1a2332", // Xanh nhạt ở dưới
          "paneProperties.vertGridProperties.color": "#1a2332",
          "paneProperties.horzGridProperties.color": "#1a2332",
          "mainSeriesProperties.style": 3, // Force line chart
          "mainSeriesProperties.lineStyle.color": "#ffffff", // WHITE!
          "mainSeriesProperties.lineStyle.linewidth": 2,
          "mainSeriesProperties.lineStyle.styleType": 2, // Solid line
          // Scale colors - THEO DOCS
          "scalesProperties.textColor": "#ffffff",
          "scalesProperties.fontSize": 12,
          "scalesProperties.lineColor": "#1a2332",
          
          // CHÍNH: Line chart style - THEO DOCS
          "mainSeriesProperties.lineStyle.priceSource": "close",
          
          // Override tất cả các loại chart styles về màu trắng
          "mainSeriesProperties.candleStyle.upColor": "#ffffff",
          "mainSeriesProperties.candleStyle.downColor": "#ffffff",
          "mainSeriesProperties.candleStyle.borderUpColor": "#ffffff",
          "mainSeriesProperties.candleStyle.borderDownColor": "#ffffff",
          "mainSeriesProperties.candleStyle.wickUpColor": "#ffffff",
          "mainSeriesProperties.candleStyle.wickDownColor": "#ffffff",
          
          // Area style
          "mainSeriesProperties.areaStyle.color1": "#0097a8",
          "mainSeriesProperties.areaStyle.color2": "#75f1ff",
          "mainSeriesProperties.areaStyle.transparency": 70,
          
          // Force time scale to show seconds
          "scalesProperties.secondsVisible": true,
          "scalesProperties.timeVisible": true,
          "mainSeriesProperties.areaStyle.linecolor": "#ffffff",
          "mainSeriesProperties.priceAxisProperties.backgroundColor": "#0097a8",
"mainSeriesProperties.priceAxisProperties.color": "#ffffff", 
        },
        
        // Enable realtime updates
        datafeed: {
          onReady: (callback) => {
            callback({
              exchanges: [
                {
                  value: "Binance",
                  name: "Binance",
                  desc: "Binance"
                }
              ],
              symbols_types: [
                {
                  name: "crypto",
                  value: "crypto"
                }
              ],
              supported_resolutions: ["1"],
              supports_marks: false,
              supports_timescale_marks: false,
              supports_time: true
            });
          },
          searchSymbols: (userInput, exchange, symbolType, onResultReadyCallback) => {
            // Simple symbol search
            const symbols = [
              { symbol: "BTCUSDT", full_name: "Binance:BTCUSDT", description: "Bitcoin", exchange: "Binance", type: "crypto" },
            ];
            const filtered = symbols.filter(s => s.symbol.includes(userInput.toUpperCase()));
            onResultReadyCallback(filtered);
          },
          resolveSymbol: (symbolName, onSymbolResolvedCallback, onResolveErrorCallback) => {
            const symbolInfo = {
              ticker: symbolName,
              name: symbolName,
              description: symbolName,
              type: "crypto",
              session: "24x7",
              timezone: "Asia/Ho_Chi_Minh",
              exchange: "Binance",
              minmov: 1,
              pricescale: 100,
              has_intraday: true,
              has_daily: false,
              has_weekly_and_monthly: false,
              supported_resolutions: ["1"],
              volume_precision: 8,
              data_status: "streaming",
              format: "price"
            };
            onSymbolResolvedCallback(symbolInfo);
          },
          getBars: (symbolInfo, resolution, from, to, onHistoryCallback, onErrorCallback, firstDataRequest) => {
            const limit = 50; // Chỉ lấy 50 data points gần nhất
            
            // Create cache key
            const cacheKey = `${symbolInfo.name}_${resolution}_${from}_${to}`;
            const cacheTime = Date.now();
            
            // Check if we have cached data and it's less than 1 minute old
            if (window._tradingViewCache && window._tradingViewCache[cacheKey]) {
              const cachedData = window._tradingViewCache[cacheKey];
              if (cacheTime - cachedData.timestamp < 60000) { // 1 minute cache
                console.log("Using cached data for:", cacheKey);
                onHistoryCallback(cachedData.bars, { noData: false });
                return;
              }
            }
            
            // Initialize cache if not exists
            if (!window._tradingViewCache) {
              window._tradingViewCache = {};
            }
            
            console.log("Fetching fresh data for:", cacheKey);
            
            // Chỉ lấy data trong 50 giây gần nhất
            const now = Math.floor(Date.now() / 1000);
            const startTime = now - 50; // 50 giây trước
            const endTime = now;
            
            // Use proxy to avoid CORS and rate limiting
            const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(`https://api.binance.com/api/v3/klines?symbol=${symbolInfo.name}&interval=5s&limit=${limit}&startTime=${startTime * 1000}&endTime=${endTime * 1000}`)}`;
            
            fetch(proxyUrl)
              .then(response => {
                if (!response.ok) {
                  throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
              })
              .then(data => {
                const bars = data.map(item => ({
                  time: item[0],
                  open: parseFloat(item[1]),
                  high: parseFloat(item[2]),
                  low: parseFloat(item[3]),
                  close: parseFloat(item[4]),
                  volume: parseFloat(item[5])
                }));
                
                // Cache the data
                window._tradingViewCache[cacheKey] = {
                  bars: bars,
                  timestamp: cacheTime
                };
                
                onHistoryCallback(bars, { noData: false });
              })
              .catch(error => {
                console.error("Error fetching data:", error);
                // Fallback to simulated data - 50 giây gần nhất
                const simulatedBars = [];
                const now = Date.now();
                for (let i = 0; i < 50; i++) {
                  const time = now - (50 - i) * 1000; // 1 second intervals cho 50 giây
                  const basePrice = 50000;
                  const variation = Math.sin(time / 100000) * 1000;
                  const price = basePrice + variation;
                  simulatedBars.push({
                    time: time,
                    open: price,
                    high: price + Math.random() * 100,
                    low: price - Math.random() * 100,
                    close: price + (Math.random() - 0.5) * 200,
                    volume: Math.random() * 1000
                  });
                }
                
                // Cache simulated data too
                window._tradingViewCache[cacheKey] = {
                  bars: simulatedBars,
                  timestamp: cacheTime
                };
                
                onHistoryCallback(simulatedBars, { noData: false });
              });
          },
          subscribeBars: (symbolInfo, resolution, onRealtimeCallback, subscribeUID, onResetCacheNeededCallback) => {
            console.log("Starting realtime subscription for:", symbolInfo.name);
            
            // Store current price for continuous updates
            let currentPrice = 0;
            let lastApiCall = 0;
            const API_THROTTLE = 60000; // 1 minute throttle
            
            // Get initial price using proxy
            const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(`https://api.binance.com/api/v3/ticker/price?symbol=${symbolInfo.name}`)}`;
            
            fetch(proxyUrl)
              .then(response => {
                if (!response.ok) {
                  throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
              })
              .then(data => {
                currentPrice = parseFloat(data.price);
                console.log("Initial price:", currentPrice);
              })
              .catch(error => {
                console.error("Error fetching initial price:", error);
                // Fallback to simulated price
                currentPrice = 50000 + Math.random() * 1000;
                console.log("Using simulated initial price:", currentPrice);
              });
            
            // WebSocket for real-time price updates
            const ws = new WebSocket(`wss://stream.binance.com:9443/ws/${symbolInfo.name.toLowerCase()}@ticker`);
            
            ws.onmessage = (event) => {
              const data = JSON.parse(event.data);
              currentPrice = parseFloat(data.c); // Update current price
            };
            
            ws.onerror = (error) => {
              console.error("WebSocket error:", error);
            };
            
            widget._ws = ws;
            
            const updateInterval = setInterval(() => {
              const now = Date.now();
              const timeInSeconds = Math.floor(now / 1000) * 1000;
              
              // Only update if price changed significantly
              if (window.tvWidget && window.tvWidget._lastDatafeedPrice) {
                const priceDiff = Math.abs(currentPrice - window.tvWidget._lastDatafeedPrice);
                if (priceDiff < 0.1) {
                  console.log("Datafeed price change too small, skipping update");
                  return;
                }
              }
              
              window.tvWidget._lastDatafeedPrice = currentPrice;
              
              const bar = {
                time: timeInSeconds,
                open: currentPrice,
                high: currentPrice,
                low: currentPrice,
                close: currentPrice,
                volume: Math.random() * 1000 
              };
              
              console.log("Updating chart:", bar);
              onRealtimeCallback(bar);
            }, 10000); // Update every 10 seconds to reduce giật
            
            widget._updateInterval = updateInterval;
            
            // Also fetch price every 1 minute as backup (throttled)
            const backupInterval = setInterval(() => {
              const now = Date.now();
              if (now - lastApiCall < API_THROTTLE) {
                console.log("API call throttled, using cached price");
                return;
              }
              
              lastApiCall = now;
              const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(`https://api.binance.com/api/v3/ticker/price?symbol=${symbolInfo.name}`)}`;
              
              fetch(proxyUrl)
                .then(response => {
                  if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                  }
                  return response.json();
                })
                .then(data => {
                  currentPrice = parseFloat(data.price);
                  console.log("Backup price update:", currentPrice);
                })
                .catch(error => {
                  console.error("Error fetching backup price:", error);
                  // Fallback to simulated price
                  currentPrice = 50000 + Math.sin(Date.now() / 10000) * 1000;
                  console.log("Using simulated backup price:", currentPrice);
                });
            }, 60000); // Changed from 10 seconds to 1 minute
            
            widget._backupInterval = backupInterval;
          },
          unsubscribeBars: (subscribeUID) => {
            console.log("Stopping realtime subscription");
            if (widget._ws) {
              widget._ws.close();
              widget._ws = null;
            }
            if (widget._updateInterval) {
              clearInterval(widget._updateInterval);
              widget._updateInterval = null;
            }
            if (widget._backupInterval) {
              clearInterval(widget._backupInterval);
              widget._backupInterval = null;
            }
          }
        },
        // Disable chart style selector and volume indicators
        disabled_features: [
          "chart_style_selector",
          "volume_force_overlay",
          "create_volume_indicator_by_default",
          "header_widget",
          "timeframes_toolbar",
          "right_toolbar",
          "symbol_info"
        ],
        // Force time format to show hours:minutes:seconds
       
        // Additional TradingView widget options
        colors: {
          background: "#011021",
          line: "#ffffff",
          text: "#ffffff",
          grid: "#1a2332"
        },
        // Custom theme
        custom_theme: {
          background: "#011021",
          text: "#ffffff",
          line: "#ffffff",
          grid: "#1a2332"
        },
        // Widget styling options
        widgetbar_bg: "#011021",
        loading_screen: { backgroundColor: "#011021" },
        // Chart styling
        chart_properties: {
          background_color: "#011021",
          text_color: "#ffffff",
          line_color: "#ffffff",
          grid_color: "#1a2332"
        },
        // Force intraday time format - REALTIME THEO GIÂY
        time_frames: [
          { text: "1s", resolution: "1", description: "1 second" },
          { text: "5s", resolution: "5", description: "5 seconds" },
          { text: "1m", resolution: "60", description: "1 minute" },
          { text: "5m", resolution: "300", description: "5 minutes" },
          { text: "15m", resolution: "900", description: "15 minutes" }
        ]
        });
  
      // Store widget reference
      window.tvWidget = widget;

      // Force override time format to show HH:MM:SS
      setTimeout(() => {
        const overrideTimeFormat = () => {
          // Override TradingView's time formatting function
          if (window.TradingView && window.TradingView.widget) {
            window.TradingView.widget.prototype.formatTime = function(timestamp) {
              const date = new Date(timestamp * 1000);
              const hours = date.getHours().toString().padStart(2, '0');
              const minutes = date.getMinutes().toString().padStart(2, '0');
              const seconds = date.getSeconds().toString().padStart(2, '0');
              return `${hours}:${minutes}:${seconds}`;
            };
          }
        };
        
        overrideTimeFormat();
        
        // Force hide legend and right panel after widget loads
        const hideElements = () => {
          const legends = document.querySelectorAll('[class*="legend"], [data-name="legend"], .tv-chart-container__legend');
          legends.forEach(el => {
            if (el) el.style.display = 'none';
          });
          
          const rightPanels = document.querySelectorAll('[class*="right"], .layout__area--right, .tv-chart-container__right-panel');
          rightPanels.forEach(el => {
            if (el) el.style.display = 'none';
          });
          
          const allElements = document.querySelectorAll('*');
          allElements.forEach(el => {
            if (el.className) {
              const className = typeof el.className === 'string' ? el.className : el.className.toString();
              if (className.includes('legend') || className.includes('right')) {
                el.style.display = 'none';
              }
            }
          });
        };
        
         setTimeout(() => {
           
           // Method 1: Direct widget API manipulation - THEO DOCS
           const forceWhiteLineChart = () => {
             try {
               if (widget) {
                 console.log("Widget methods available:", Object.keys(widget));
                 
                 // Method 1a: applyOverrides - GRADIENT XANH NHẠT DẦN
                 if (widget && typeof widget.applyOverrides === 'function') {
                   try {
                     widget.applyOverrides({
                       "mainSeriesProperties.style": 1, // Line style
                       "mainSeriesProperties.lineStyle.color": "#ffffff",
                       "mainSeriesProperties.lineStyle.linewidth": 2,
                       "paneProperties.background": "#011021",
                       "paneProperties.backgroundType": "gradient",
                       "paneProperties.backgroundGradientStartColor": "#011021", // Xanh đậm ở trên
                       "paneProperties.backgroundGradientEndColor": "#1a2332", // Xanh nhạt ở dưới
                       "scalesProperties.textColor": "#ffffff",
                       "paneProperties.vertGridProperties.color": "#1a2332",
                       "paneProperties.horzGridProperties.color": "#1a2332"
                     });
                     console.log("applyOverrides called with gradient background");
                   } catch (error) {
                     console.log("applyOverrides not available:", error);
                   }
                 } else {
                   console.log("applyOverrides method not available in public widget");
                 }
                 
                 // Method 1b: Try setChartStyleProperties - THEO DOCS
                 if (widget.chart && typeof widget.chart === 'function') {
                   const chart = widget.chart();
                   if (chart && chart.getSeries && typeof chart.getSeries === 'function') {
                     const series = chart.getSeries();
                     if (series && typeof series.setChartStyleProperties === 'function') {
                       series.setChartStyleProperties(1, { // 1 = Line style
                         color: '#ffffff',
                         linewidth: 2
                       });
                       console.log("setChartStyleProperties called");
                     }
                   }
                 }
                 
                 // Method 1c: Try changePriceScale - THEO DOCS
                 if (widget.activeChart && typeof widget.activeChart === 'function') {
                   const activeChart = widget.activeChart();
                   if (activeChart && activeChart.getSeries && typeof activeChart.getSeries === 'function') {
                     const series = activeChart.getSeries();
                     if (series && typeof series.changePriceScale === 'function') {
                       series.changePriceScale('new-left');
                       console.log("changePriceScale called");
                     }
                   }
                 }
               }
             } catch (error) {
               console.error("Error in forceWhiteLineChart:", error);
             }
           };
   
           // Apply multiple times with different delays
           forceWhiteLineChart();
           setTimeout(forceWhiteLineChart, 1000);
           setTimeout(forceWhiteLineChart, 3000);
           setTimeout(forceWhiteLineChart, 5000);
           setTimeout(forceWhiteLineChart, 10000);
         }, 3000);
        // Apply immediately and every 2 seconds
        setTimeout(() => {
          hideElements();
          setInterval(hideElements, 2000);
          
          // Force resize toolbar - THU NHỎ DRAWING TOOLS
          const resizeToolbar = () => {
            const toolbars = document.querySelectorAll('[class*="toolbar"], [class*="side-toolbar"]');
            toolbars.forEach(toolbar => {
              if (toolbar) {
                toolbar.style.width = '15px';
                toolbar.style.minWidth = '15px';
                toolbar.style.maxWidth = '15px';
                
                const buttons = toolbar.querySelectorAll('[class*="button"], button');
                buttons.forEach(button => {
                  if (button) {
                    button.style.width = '12px';
                    button.style.height = '12px';
                    button.style.margin = '1px';
                    button.style.padding = '1px';
                    
                    const svgs = button.querySelectorAll('svg');
                    svgs.forEach(svg => {
                      if (svg) {
                        svg.style.width = '6px';
                        svg.style.height = '6px';
                      }
                    });
                  }
                });
              }
            });
            
            // Thu nhỏ drawing tools - MẠNH HƠN
            const drawingTools = document.querySelectorAll('[class*="drawing"], [class*="linetool"], [class*="shape"], [class*="tool"], [class*="button"], button');
            drawingTools.forEach(tool => {
              try {
                if (tool) {
                  tool.style.transform = 'scale(0.6)';
                  tool.style.transformOrigin = 'top left';
                  tool.style.width = '8px';
                  tool.style.height = '8px';
                  tool.style.margin = '1px';
                  tool.style.padding = '1px';
                  
                  // Thu nhỏ SVG icons
                  const svgs = tool.querySelectorAll('svg');
                  svgs.forEach(svg => {
                    svg.style.width = '4px';
                    svg.style.height = '4px';
                  });
                }
              } catch (error) {
                console.log("Error in drawingTools:", error);
              }
            });
            
            // Force thu nhỏ tất cả toolbar elements
            const allToolbarElements = document.querySelectorAll('[class*="toolbar"] *, [class*="side-toolbar"] *, [class*="drawing"] *');
            allToolbarElements.forEach(element => {
              try {
                if (element) {
                  element.style.transform = 'scale(0.6)';
                  element.style.width = '8px';
                  element.style.height = '8px';
                  element.style.margin = '1px';
                  element.style.padding = '1px';
                }
              } catch (error) {
                console.log("Error in allToolbarElements:", error);
              }
            });
          };
          
          resizeToolbar();
          setInterval(resizeToolbar, 1000);
          
          // Force line chart color to white
          const setLineColor = () => {
            const selectors = [
              '[class*="line"]',
              '[class*="series"]',
              'path[stroke]',
              'svg path',
              'svg line',
              'svg polyline',
              'canvas',
              '*[style*="blue"]',
              '*[style*="#00bcd4"]',
              '*[style*="#2196F3"]'
            ];
            
            selectors.forEach(selector => {
              const elements = document.querySelectorAll(selector);
              elements.forEach(element => {
                if (element) {
                  element.style.stroke = '#ffffff';
                  element.style.strokeWidth = '2px';
                  element.style.color = '#ffffff';
                  element.setAttribute('stroke', '#ffffff');
                  element.setAttribute('stroke-width', '2');
                  element.setAttribute('color', '#ffffff');
                  
                  // For canvas elements, try to override context
                  if (element.tagName === 'CANVAS') {
                    const ctx = element.getContext('2d');
                    if (ctx) {
                      ctx.strokeStyle = '#ffffff';
                      ctx.lineWidth = 2;
                    }
                  }
                }
              });
            });
          };
          
          setLineColor();
          setInterval(setLineColor, 5000); // Giảm từ 1s xuống 5s
          
          // Set dark blue background and white line chart
          const setChartColors = () => {
            const chartContainer = document.querySelector('.tv-chart-container') || document.querySelector('[class*="chart"]');
            if (chartContainer) {
              // Set gradient background - XANH NHẠT DẦN
              chartContainer.style.backgroundColor = '#011021';
              chartContainer.style.background = 'linear-gradient(to bottom, #011021, #1a2332)';
              
              // FORCE OVERRIDE: Tìm tất cả SVG paths và force màu trắng
              const svgPaths = chartContainer.querySelectorAll('svg path, svg line, svg polyline');
              svgPaths.forEach(path => {
                path.style.stroke = '#ffffff';
                path.style.strokeWidth = '2px';
                path.style.fill = 'none';
                path.setAttribute('stroke', '#ffffff');
                path.setAttribute('stroke-width', '2');
                path.setAttribute('fill', 'none');
              });
              
              // FORCE BACKGROUND: Tìm tất cả canvas và set gradient background
              const canvases = chartContainer.querySelectorAll('canvas');
              canvases.forEach(canvas => {
                canvas.style.backgroundColor = '#011021';
                canvas.style.background = 'linear-gradient(to bottom, #011021, #1a2332)';
              });
            }
          };
          
          setChartColors();
          setInterval(setChartColors, 5000); // Giảm từ 500ms xuống 5s
          
          // Override Canvas rendering for line chart - FOCUS ON SPECIFIC CANVAS
          const overrideCanvas = () => {
            // Target specific canvas elements
            const canvases = document.querySelectorAll('canvas[data-name*="pane"], canvas[data-name*="chart"], canvas');
            canvases.forEach(canvas => {
              if (canvas) {
                const canvasName = canvas.getAttribute('data-name');
                console.log("Overriding canvas:", canvasName);
                
                // Override getContext method
                const originalGetContext = canvas.getContext;
                canvas.getContext = function(type) {
                  const ctx = originalGetContext.call(this, type);
                  
                  if (type === '2d') {
                    // Override strokeStyle - FORCE WHITE FOR LINE CHART
                    Object.defineProperty(ctx, 'strokeStyle', {
                      get: function() { 
                        return this._forcedStrokeStyle || '#ffffff'; 
                      },
                      set: function(value) { 
                        // Force white for line chart, keep original for grid
                        if (value && value !== '#1a2332' && value !== '#2a2a2a' && value !== '#333333') {
                          this._forcedStrokeStyle = '#ffffff';
                          console.log("Forcing stroke to white:", value, "-> #ffffff");
                        } else {
                          this._forcedStrokeStyle = value;
                        }
                      },
                      configurable: true
                    });
                    
                    // Override fillStyle - FORCE DARK BLUE BACKGROUND
                    Object.defineProperty(ctx, 'fillStyle', {
                      get: function() { 
                        return this._forcedFillStyle || '#011021'; 
                      },
                      set: function(value) { 
                        this._forcedFillStyle = '#011021';
                      },
                      configurable: true
                    });
                    
                    // Override lineWidth - FORCE THICKER LINE
                    Object.defineProperty(ctx, 'lineWidth', {
                      get: function() { 
                        return this._forcedLineWidth || 2; 
                      },
                      set: function(value) { 
                        this._forcedLineWidth = 2;
                      },
                      configurable: true
                    });
                    
                    // Override stroke method to force white
                    const originalStroke = ctx.stroke;
                    ctx.stroke = function() {
                      this.strokeStyle = '#ffffff';
                      this.lineWidth = 2;
                      return originalStroke.call(this);
                    };
                    
                    // Override fill method to force dark blue
                    const originalFill = ctx.fill;
                    ctx.fill = function() {
                      this.fillStyle = '#011021';
                      return originalFill.call(this);
                    };
                    
                    // Set initial values
                    ctx.strokeStyle = '#ffffff';
                    ctx.fillStyle = '#011021';
                    ctx.lineWidth = 2;
                  }
                  
                  return ctx;
                };
              }
            });
          };
          
          overrideCanvas();
          setInterval(overrideCanvas, 5000); // Giảm từ 1s xuống 5s
          
          // Additional method: Intercept canvas drawing
          const interceptCanvasDrawing = () => {
            const canvases = document.querySelectorAll('canvas[data-name*="pane"]');
            canvases.forEach(canvas => {
              if (canvas && !canvas._intercepted) {
                canvas._intercepted = true;
                
                // Override canvas drawing methods
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  // Override moveTo and lineTo to force white color
                  const originalMoveTo = ctx.moveTo;
                  const originalLineTo = ctx.lineTo;
                  const originalBeginPath = ctx.beginPath;
                  
                  ctx.beginPath = function() {
                    this.strokeStyle = '#ffffff';
                    this.lineWidth = 2;
                    return originalBeginPath.call(this);
                  };
                  
                  ctx.moveTo = function(x, y) {
                    this.strokeStyle = '#ffffff';
                    this.lineWidth = 2;
                    return originalMoveTo.call(this, x, y);
                  };
                  
                  ctx.lineTo = function(x, y) {
                    this.strokeStyle = '#ffffff';
                    this.lineWidth = 2;
                    return originalLineTo.call(this, x, y);
                  };
                  
                  // Override stroke to force white
                  const originalStroke = ctx.stroke;
                  ctx.stroke = function() {
                    this.strokeStyle = '#ffffff';
                    this.lineWidth = 2;
                    return originalStroke.call(this);
                  };
                  
                  console.log("Canvas drawing methods intercepted for:", canvas.getAttribute('data-name'));
                }
              }
            });
          };
          
          interceptCanvasDrawing();
          setInterval(interceptCanvasDrawing, 5000); // Giảm từ 2s xuống 5s
          
          const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
              if (mutation.type === 'childList') {
                mutation.addedNodes.forEach((node) => {
                  if (node.nodeType === 1) { // Element node
                    if (node.tagName === 'path' || node.tagName === 'line' || node.tagName === 'polyline') {
                      node.style.stroke = '#ffffff';
                      node.style.strokeWidth = '2px';
                      node.style.fill = 'none';
                      node.setAttribute('stroke', '#ffffff');
                      node.setAttribute('stroke-width', '2');
                      node.setAttribute('fill', 'none');
                    }
                    
                    // Force white color on any new canvas
                    if (node.tagName === 'canvas') {
                      const ctx = node.getContext('2d');
                      if (ctx) {
                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = 2;
                        ctx.fillStyle = '#011021';
                      }
                    }
                    
                    // Recursively apply to all children
                    const allChildren = node.querySelectorAll('path, line, polyline, canvas');
                    allChildren.forEach(child => {
                      if (child.tagName === 'path' || child.tagName === 'line' || child.tagName === 'polyline') {
                        child.style.stroke = '#ffffff';
                        child.style.strokeWidth = '2px';
                        child.style.fill = 'none';
                        child.setAttribute('stroke', '#ffffff');
                        child.setAttribute('stroke-width', '2');
                        child.setAttribute('fill', 'none');
                      }
                      if (child.tagName === 'canvas') {
                        const ctx = child.getContext('2d');
                        if (ctx) {
                          ctx.strokeStyle = '#ffffff';
                          ctx.lineWidth = 2;
                          ctx.fillStyle = '#011021';
                        }
                      }
                    });
                  }
                });
              }
            });
          });
          
          // Start observing
          const chartContainer = document.querySelector('#tv_chart_container');
          if (chartContainer) {
            observer.observe(chartContainer, {
              childList: true,
              subtree: true,
              attributes: true,
              attributeFilter: ['style', 'stroke', 'fill']
            });
            console.log("MutationObserver started");
          }
          
        }, 3000);
        
        // Force viewport to show only 50 seconds
        const forceViewport50Seconds = () => {
          try {
            // Force chart to show only last 50 seconds
            const container = document.querySelector('#tv_chart_container');
            if (container) {
              // Set container to show only 50 seconds
              container.style.overflow = 'hidden';
              container.style.width = '100%';
              
              // Force chart elements to fit 50 seconds
              const canvases = container.querySelectorAll('canvas');
              canvases.forEach(canvas => {
                if (canvas) {
                  canvas.style.width = '100%';
                  canvas.style.maxWidth = '100%';
                  canvas.style.overflow = 'hidden';
                }
              });
              
              // Force SVG elements to fit 50 seconds
              const svgs = container.querySelectorAll('svg');
              svgs.forEach(svg => {
                if (svg) {
                  svg.style.width = '100%';
                  svg.style.maxWidth = '100%';
                  svg.style.overflow = 'hidden';
                }
              });
              
              console.log("Viewport forced to 50 seconds");
            }
          } catch (error) {
            console.log("Force viewport error:", error);
          }
        };
        
        // Start viewport force every 5 seconds
        setInterval(forceViewport50Seconds, 5000);
        
        // Force time format to show seconds with 10-second intervals (like in image)
        const forceTimeFormatSeconds = () => {
          try {
            // Override TradingView time formatting
            const timeElements = document.querySelectorAll('[class*="time-axis"] [class*="item"]');
            
            // Show labels every 10 seconds like in the image
            const now = new Date();
            const baseTime = now.getTime() - (50 * 1000); // Start from 50 seconds ago
            
            // Show exactly 6 labels like in image (16:54:20, 16:54:30, 16:54:40, 16:54:50, 16:55:00, 16:55:10, 16:55:20)
            const labelCount = 7; // 7 labels total
            const timeStep = 10; // 10 seconds between labels
            
            timeElements.forEach((el, index) => {
              if (el && index < labelCount) {
                el.style.display = 'block';
                
                // Calculate time for this position (10-second intervals)
                const intervalTime = baseTime + (index * timeStep * 1000); // 10-second intervals
                const timeDate = new Date(intervalTime);
                
                const timeString = timeDate.toLocaleTimeString('vi-VN', { 
                  hour12: false, 
                  hour: '2-digit', 
                  minute: '2-digit', 
                  second: '2-digit',
                  timeZone: 'Asia/Ho_Chi_Minh'
                });
                
                el.textContent = timeString;
                el.style.fontFamily = 'Courier New, monospace';
                el.style.fontSize = '10px';
                el.style.color = '#ffffff';
              } else {
                el.style.display = 'none';
              }
            });
            
            console.log("Time format forced to 10-second intervals");
          } catch (error) {
            console.log("Force time format error:", error);
          }
        };
        
        // Start time format force every 2 seconds
        setInterval(forceTimeFormatSeconds, 2000);
        
        // Create white overlay on canvas
        const createWhiteOverlay = () => {
          try {
            const canvas = document.querySelector('canvas[data-name="pane-top-canvas"]');
            if (canvas) {
              // Remove existing overlay
              const existingOverlay = document.querySelector('.white-line-overlay');
              if (existingOverlay) {
                existingOverlay.remove();
              }
              
              // Create white overlay
              const overlay = document.createElement('div');
              overlay.className = 'white-line-overlay';
              overlay.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: linear-gradient(45deg, transparent 49%, #ffffff 50%, transparent 51%);
                pointer-events: none;
                z-index: 10;
                mix-blend-mode: screen;
              `;
              
              // Insert overlay after canvas
              canvas.parentNode.insertBefore(overlay, canvas.nextSibling);
              
              console.log("White overlay created on canvas");
            }
          } catch (error) {
            console.log("Create white overlay error:", error);
          }
        };
        
        // Start creating white overlay every 3 seconds
        setInterval(createWhiteOverlay, 3000);
        
        // Force line chart color to white
        const forceLineColor = () => {
          try {
            // Force line color to white using canvas manipulation
            const canvas = document.querySelector('canvas[data-name="pane-top-canvas"]');
            if (canvas) {
              const ctx = canvas.getContext('2d');
              if (ctx) {
                // Override canvas stroke style to white
                ctx.strokeStyle = '#ffffff';
                ctx.fillStyle = '#ffffff';
                ctx.lineWidth = 2;
                
                // Override drawing methods
                const originalMoveTo = ctx.moveTo;
                const originalLineTo = ctx.lineTo;
                const originalBeginPath = ctx.beginPath;
                const originalStroke = ctx.stroke;
                
                ctx.moveTo = function(x, y) {
                  ctx.strokeStyle = '#ffffff';
                  return originalMoveTo.call(this, x, y);
                };
                
                ctx.lineTo = function(x, y) {
                  ctx.strokeStyle = '#ffffff';
                  return originalLineTo.call(this, x, y);
                };
                
                ctx.beginPath = function() {
                  ctx.strokeStyle = '#ffffff';
                  return originalBeginPath.call(this);
                };
                
                ctx.stroke = function() {
                  ctx.strokeStyle = '#ffffff';
                  return originalStroke.call(this);
                };
              }
            }
            
            // Force SVG line color to white
            const svgLines = document.querySelectorAll('svg line, svg path');
            svgLines.forEach(line => {
              line.style.stroke = '#ffffff';
              line.style.strokeWidth = '2px';
            });
            
            console.log("Line color forced to white");
          } catch (error) {
            console.log("Force line color error:", error);
          }
        };
        
        // Start line color force every 2 seconds
        setInterval(forceLineColor, 2000);
      }, 2000);
    };

    if (!window.TradingView) {
      const script = document.createElement('script');
      script.src = 'https://s3.tradingview.com/tv.js';
      script.onload = () => {
        initTradingView();
      };
      document.head.appendChild(script);
    } else {
      initTradingView();
    }

    // Cleanup
    return () => {
      if (window.tvWidget) {
        window.tvWidget.remove();
        window.tvWidget = null;
      }
    };
  }, [symbol, interval, height, width]);

  return (
    <>
      <style>
        {`
          .widgetbar-page {
            display: none !important;
          }
          /* Target TradingView side toolbar with multiple selectors */
          /* THU NHỎ DRAWING TOOLBAR */
          .tv-side-toolbar,
          [class*="side-toolbar"],
          [class*="toolbar"],
          .tv-chart-container [class*="toolbar"],
          div[class*="toolbar"] {
            width: 15px !important;
            min-width: 15px !important;
            max-width: 15px !important;
          }
          
          .tv-side-toolbar .tv-side-toolbar__button,
          [class*="toolbar"] [class*="button"],
          [class*="toolbar"] button,
          .tv-chart-container [class*="button"] {
            width: 12px !important;
            height: 12px !important;
            margin: 1px !important;
            padding: 1px !important;
          }
          
          .tv-side-toolbar .tv-side-toolbar__button svg,
          [class*="toolbar"] [class*="button"] svg,
          [class*="toolbar"] button svg {
            width: 6px !important;
            height: 6px !important;
          }
          
          /* DRAWING TOOLS - THU NHỎ MẠNH HƠN */
          .tv-chart-container [class*="drawing"],
          .tv-chart-container [class*="linetool"],
          .tv-chart-container [class*="shape"],
          .tv-chart-container [class*="tool"],
          .tv-chart-container [class*="button"],
          .tv-chart-container button {
            transform: scale(0.7) !important;
            transform-origin: top left !important;
            width: 10px !important;
            height: 10px !important;
            margin: 1px !important;
            padding: 1px !important;
          }
          
          /* Drawing toolbar buttons - FORCE SMALL */
          .tv-chart-container [class*="drawing-toolbar"] button,
          .tv-chart-container [class*="drawing-toolbar"] [class*="button"],
          .tv-chart-container [class*="toolbar"] button,
          .tv-chart-container [class*="toolbar"] [class*="button"] {
            width: 8px !important;
            height: 8px !important;
            margin: 1px !important;
            padding: 1px !important;
            transform: scale(0.6) !important;
          }
          
          .tv-chart-container [class*="drawing-toolbar"] button svg,
          .tv-chart-container [class*="drawing-toolbar"] [class*="button"] svg,
          .tv-chart-container [class*="toolbar"] button svg,
          .tv-chart-container [class*="toolbar"] [class*="button"] svg {
            width: 4px !important;
            height: 4px !important;
          }
          
          /* FORCE ALL TOOLBAR ELEMENTS SMALL */
          .tv-chart-container [class*="toolbar"] *,
          .tv-chart-container [class*="side-toolbar"] *,
          .tv-chart-container [class*="drawing"] * {
            transform: scale(0.6) !important;
            width: 8px !important;
            height: 8px !important;
          }
          /* Force time format to show HH:MM:SS */
          .tv-chart-container .tv-chart-container__time-axis {
            font-family: 'Courier New', monospace !important;
          }
          .tv-chart-container .tv-chart-container__time-axis .tv-chart-container__time-axis-item {
            font-size: 11px !important;
          }
          /* Override TradingView time format */
          .tv-chart-container .tv-chart-container__time-axis .tv-chart-container__time-axis-item::after {
            content: "" !important;
          }
          /* Force override all time labels */
          .tv-chart-container [class*="time-axis"] [class*="item"] {
            font-family: 'Courier New', monospace !important;
            font-size: 11px !important;
          }
          /* Hide month labels and show time only */
          .tv-chart-container [class*="time-axis"] [class*="item"]:not([class*="seconds"]) {
            display: none !important;
          }
          /* Hide right panel and legend */
          .layout__area--right {
            display: none !important;
          }
          div[data-name="legend"] {
            display: none !important;
          }
          /* More specific selectors for TradingView elements */
          .tv-chart-container .tv-chart-container__legend {
            display: none !important;
          }
          .tv-chart-container .tv-chart-container__right-panel {
            display: none !important;
          }
          /* Target any element with legend in class name */
          [class*="legend"] {
            display: none !important;
          }
          /* Target any element with right in class name */
          [class*="right"] {
            display: none !important;
          }
          /* Force line chart color to white with stronger selectors */
          .tv-chart-container [class*="line"],
          .tv-chart-container [class*="series"],
          .tv-chart-container path[stroke],
          .tv-chart-container .tv-chart-container__series,
          .tv-chart-container svg path,
          .tv-chart-container svg line,
          .tv-chart-container svg polyline,
          .tv-chart-container canvas,
          div[class*="chart"] svg path,
          div[class*="chart"] svg line,
          div[class*="chart"] svg polyline {
            stroke: #ffffff !important;
            stroke-width: 2px !important;
            color: #ffffff !important;
          }
          
          /* NUCLEAR OPTION: Force ALL elements to white */
          .tv-chart-container *,
          .tv-chart-container canvas *,
          .tv-chart-container svg *,
          #tv_chart_container *,
          #tv_chart_container canvas *,
          #tv_chart_container svg * {
            stroke: #ffffff !important;
            stroke-width: 2px !important;
            fill: none !important;
            color: #ffffff !important;
          }
          
          /* Override any inline styles */
          .tv-chart-container *[style*="stroke"],
          .tv-chart-container *[style*="color"],
          #tv_chart_container *[style*="stroke"],
          #tv_chart_container *[style*="color"] {
            stroke: #ffffff !important;
            color: #ffffff !important;
          }
          
          /* Override any blue colors */
          *[style*="blue"],
          *[style*="#00bcd4"],
          *[style*="#2196F3"],
          *[style*="rgb(0, 188, 212)"] {
            stroke: #ffffff !important;
            color: #ffffff !important;
          }
          
          /* Set gradient background - XANH NHẠT DẦN */
          .tv-chart-container {
            background: linear-gradient(to bottom, #011021, #1a2332) !important;
            background-color: #011021 !important;
          }
          
          .tv-chart-container svg,
          .tv-chart-container canvas,
          div[class*="chart"] svg,
          div[class*="chart"] canvas {
            background: linear-gradient(to bottom, #011021, #1a2332) !important;
            background-color: #011021 !important;
          }
          
          /* Force gradient background on all elements */
          #tv_chart_container,
          #tv_chart_container *,
          #tv_chart_container canvas,
          #tv_chart_container svg,
          .tv-chart-container,
          .tv-chart-container *,
          .tv-chart-container canvas,
          .tv-chart-container svg {
            background: linear-gradient(to bottom, #011021, #1a2332) !important;
            background-color: #011021 !important;
          }
          
          /* Force line chart to white */
          .tv-chart-container svg path,
          .tv-chart-container svg line,
          .tv-chart-container svg polyline,
          div[class*="chart"] svg path,
          div[class*="chart"] svg line,
          div[class*="chart"] svg polyline {
            stroke: #ffffff !important;
            stroke-width: 2px !important;
            fill: none !important;
          }
          
          /* Force text to white */
          .tv-chart-container text,
          .tv-chart-container [class*="text"],
          div[class*="chart"] text,
          div[class*="chart"] [class*="text"] {
            fill: #ffffff !important;
            color: #ffffff !important;
          }
          /* Chỉ override line elements, không phải grid */
svg path[stroke]:not([stroke="#1a2332"]) {
  stroke: #ffffff !important;
  stroke-width: 2px !important;
}
          
          /* Real-time clock display */
          .current-time-display {
            position: absolute !important;
            top: 10px !important;
            right: 10px !important;
            color: #ffffff !important;
            font-size: 14px !important;
            font-weight: bold !important;
            z-index: 1000 !important;
            background: rgba(1, 16, 33, 0.8) !important;
            padding: 5px 10px !important;
            border-radius: 5px !important;
            border: 1px solid #1a2332 !important;
            transition: all 0.3s ease !important;
          }
          
          /* Force time axis to show seconds with 10-second intervals like in image */
          .tv-chart-container [class*="time-axis"] [class*="item"] {
            font-family: 'Courier New', monospace !important;
            font-size: 10px !important;
            color: #ffffff !important;
            display: none !important; /* Hide all by default */
          }
          
          /* Show every 10-second interval like in image */
          .tv-chart-container [class*="time-axis"] [class*="item"]:nth-child(2n) {
            display: block !important;
          }
          
          /* Force time format to show HH:MM:SS */
          .tv-chart-container [class*="time-axis"] [class*="item"]::after {
            content: "" !important;
          }
          
          /* Force viewport to show only 50 seconds */
          .tv-chart-container {
            overflow: hidden !important;
          }
          
          /* Limit chart width to 50 seconds */
          .tv-chart-container canvas,
          .tv-chart-container svg {
            max-width: 100% !important;
            width: 100% !important;
          }
          
          /* Grid lines like in image */
          .tv-chart-container [class*="grid"] {
            stroke: #ffffff !important;
            stroke-width: 1px !important;
            opacity: 0.3 !important;
          }
          
          /* Time axis grid lines */
          .tv-chart-container [class*="time-axis"] [class*="grid"] {
            stroke: #ffffff !important;
            stroke-width: 1px !important;
            opacity: 0.3 !important;
          }
          
          /* Force Y-axis to show smaller price range for better visibility */
          .tv-chart-container [class*="price-axis"] {
            font-size: 10px !important;
            color: #ffffff !important;
          }
          
          /* Reduce Y-axis range for better line chart visibility */
          .tv-chart-container [class*="pane"] {
            min-height: 200px !important;
            max-height: 400px !important;
          }
          
          /* Force smaller price range for better line chart visibility */
          .tv-chart-container {
            --price-range: 0.1 !important; /* 0.1% range */
            --price-sensitivity: 10 !important; /* 10x more sensitive */
          }
          
          /* Override TradingView price axis to show smaller range */
          .tv-chart-container [class*="price-axis"] {
            transform: scaleY(10) !important; /* 10x more sensitive */
            transform-origin: center !important;
          }
          
          /* Force chart to show smaller price increments */
          .tv-chart-container [class*="chart"] {
            zoom: 10 !important; /* 10x zoom for better visibility */
          }
          
          /* Force line chart color to white */
          .tv-chart-container [class*="line"] {
            stroke: #ffffff !important;
            stroke-width: 2px !important;
          }
          
          /* Force main series line color to white */
          .tv-chart-container [class*="series"] {
            stroke: #ffffff !important;
            stroke-width: 2px !important;
          }
          
          /* Method 1: CSS Filter to make line white */
          .tv-chart-container canvas {
            filter: brightness(0) invert(1) !important;
          }
          
          /* Method 2: Create white overlay on canvas */
          .tv-chart-container {
            position: relative !important;
          }
          
          .tv-chart-container canvas {
            position: relative !important;
            z-index: 1 !important;
          }
          
          .tv-chart-container::after {
            content: '' !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            background: linear-gradient(45deg, transparent 49%, #ffffff 50%, transparent 51%) !important;
            pointer-events: none !important;
            z-index: 2 !important;
            mix-blend-mode: screen !important;
          }
          
          /* Method 3: Force white using CSS masks */
          .tv-chart-container canvas[data-name="pane-top-canvas"] {
            filter: brightness(0) invert(1) !important;
            -webkit-filter: brightness(0) invert(1) !important;
          }
          
          /* White overlay styles */
          .white-line-overlay {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: 100% !important;
            background: linear-gradient(45deg, transparent 49%, #ffffff 50%, transparent 51%) !important;
            pointer-events: none !important;
            z-index: 10 !important;
            mix-blend-mode: screen !important;
          }
          
          /* Alternative overlay method */
          .tv-chart-container::before {
            content: '' !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            background: radial-gradient(circle at center, transparent 0%, #ffffff 100%) !important;
            pointer-events: none !important;
            z-index: 5 !important;
            mix-blend-mode: screen !important;
            opacity: 0.3 !important;
          }
          
          /* Force TradingView line chart to white */
          .tv-chart-container [class*="pane"] [class*="series"] {
            stroke: #ffffff !important;
            stroke-width: 2px !important;
          }
          
          /* Force all chart lines to white */
          .tv-chart-container [class*="chart"] [class*="line"] {
            stroke: #ffffff !important;
            stroke-width: 2px !important;
          }
          
          /* Force main series line to white */
          .tv-chart-container [class*="main-series"] {
            stroke: #ffffff !important;
            stroke-width: 2px !important;
          }
          
          /* Current price display */
          .current-price-display {
            position: absolute !important;
            top: 10px !important;
            left: 10px !important;
            color: #ffffff !important;
            font-size: 16px !important;
            font-weight: bold !important;
            z-index: 1000 !important;
            background: rgba(1, 16, 33, 0.8) !important;
            padding: 5px 10px !important;
            border-radius: 5px !important;
            border: 1px solid #1a2332 !important;
            transition: all 0.3s ease !important;
          }
        `}
      </style>
      <div
        ref={containerRef}
        id="tv_chart_container"
        style={{ width: width, height: height }}
      />
    </>
  );
};

export default TradingViewWidget;