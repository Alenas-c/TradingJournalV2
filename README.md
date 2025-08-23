# 📊 Automatic Trading Journal

A full-stack automatic trading journal that integrates with MyFxBook to provide comprehensive trading analytics, performance tracking, and insights.

## ✨ Features

### 🔐 Authentication
- **MyFxBook Integration**: Login with your MyFxBook credentials
- **Secure Sessions**: JWT-based authentication with automatic session management
- **Account Sync**: Automatically sync all your MyFxBook accounts

### 📈 Dashboards

#### Overview Dashboard
- Real-time account balance, equity, margin, and free margin
- Growth percentage with equity curve visualization
- Drawdown analysis and deposit/withdrawal tracking
- Key performance metrics and statistics

#### Trading Calendar
- Monthly calendar view with daily P/L visualization
- Color-coded days (green for profit, red for loss)
- Click any day to see detailed trade information
- Performance heatmap across different time periods

#### Statistics Dashboard
- Comprehensive trading statistics (win rate, profit factor, etc.)
- Risk-to-reward ratio analysis
- Performance breakdown by instrument and time
- Advanced metrics (Sharpe ratio, expectancy, etc.)

#### Trades Journal
- Complete trading history with sortable columns
- Advanced filtering by symbol, date range, and performance
- Trade details including entry/exit prices, SL/TP, duration
- Export functionality (CSV, Excel, PDF)

### 🎯 Advanced Features
- **Custom Notes & Tags**: Add personal notes and tags to trades
- **Psychology Journal**: Track daily mood and market observations
- **Chart Screenshots**: Upload and link chart images to trades
- **Automated Sync**: Background jobs keep data up-to-date
- **Performance Analytics**: Calculate Sharpe ratio, Kelly criterion, etc.

## 🛠️ Tech Stack

### Backend
- **FastAPI**: Modern, fast web framework for Python
- **PostgreSQL**: Robust relational database
- **SQLAlchemy**: Python SQL toolkit and ORM
- **Celery**: Distributed task queue for background jobs
- **Redis**: In-memory data store for caching and message broker

### Frontend
- **React 18**: Modern React with hooks
- **TypeScript**: Type-safe JavaScript
- **TailwindCSS**: Utility-first CSS framework
- **shadcn/ui**: Beautiful, accessible UI components
- **Recharts**: Composable charting library
- **React Query**: Data fetching and state management

### DevOps
- **Docker**: Containerized deployment
- **Docker Compose**: Multi-container orchestration
- **Alembic**: Database migrations

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- MyFxBook account with trading data

### 1. Clone the Repository
```bash
git clone <repository-url>
cd TradingJournalV2
```

### 2. Environment Setup
```bash
# Copy environment template
cp .env.example .env

# Edit .env with your configuration
# Make sure to change the SECRET_KEY in production!
```

### 3. Start the Application

#### Option A: Using Start Scripts (Recommended)

**Windows (Command Prompt):**
```cmd
start.bat
```

**Windows (PowerShell):**
```powershell
.\start.ps1
```

**Linux/macOS:**
```bash
./start.sh
```

#### Option B: Manual Docker Commands
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f
```

### 4. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

### 5. Login
1. Navigate to http://localhost:3000
2. Enter your MyFxBook email and password
3. The system will automatically sync your accounts and trading data

## 📚 API Endpoints

### Authentication
- `POST /auth/login` - Login with MyFxBook credentials
- `POST /auth/logout` - Logout and clear session

### Accounts
- `GET /accounts/` - Get user accounts
- `POST /accounts/sync` - Sync accounts from MyFxBook
- `GET /accounts/{id}` - Get specific account details

### Trades
- `GET /trades/{account_id}` - Get trades for account
- `POST /trades/{account_id}/sync` - Sync trades from MyFxBook

### Statistics
- `GET /stats/{account_id}/trading` - Get trading statistics
- `GET /stats/{account_id}/calendar` - Get trading calendar data

### Notes
- `POST /notes/trades` - Create trade note
- `PUT /notes/trades/{id}` - Update trade note
- `DELETE /notes/trades/{id}` - Delete trade note
- `POST /notes/psychology` - Create psychology note

## 🔧 Development

### Backend Development
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend Development
```bash
cd frontend
npm install
npm run dev
```

### Database Migrations
```bash
cd backend
alembic revision --autogenerate -m "Description"
alembic upgrade head
```

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend │────│  FastAPI Backend │────│   PostgreSQL    │
│   (Port 3000)   │    │   (Port 8000)    │    │   (Port 5432)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                       ┌─────────────────┐    ┌─────────────────┐
                       │  Celery Worker  │────│      Redis      │
                       │  (Background)   │    │   (Port 6379)   │
                       └─────────────────┘    └─────────────────┘
                                │
                       ┌─────────────────┐
                       │ MyFxBook API    │
                       │ (External)      │
                       └─────────────────┘
```

## 🔄 Automation

The system includes several automated background tasks:

- **Daily Account Sync** (6:00 AM UTC): Syncs account data from MyFxBook
- **Regular Trade Sync** (Every 4 hours): Updates trading history
- **Performance Snapshots** (7:00 AM UTC): Creates daily performance records
- **Session Cleanup**: Removes inactive sessions

## 📊 Data Flow

1. **User Login**: Authenticates with MyFxBook API, stores session token
2. **Account Sync**: Fetches account list and basic information
3. **Trade Sync**: Downloads complete trading history
4. **Data Processing**: Calculates statistics, performance metrics
5. **Visualization**: Displays data in various dashboard views
6. **Background Updates**: Keeps data fresh with scheduled tasks

## 🔒 Security

- JWT-based authentication with secure token storage
- MyFxBook session tokens stored securely in database
- CORS protection for API endpoints
- Input validation and sanitization
- Environment-based configuration

## 📈 Performance Features

### Calculated Metrics
- Win Rate and Profit Factor
- Risk-to-Reward Ratio
- Expectancy and Sharpe Ratio
- Maximum Drawdown
- Consecutive Wins/Losses
- Average Trade Duration

### Visualizations
- Equity Curve Charts
- Monthly Returns Heatmap
- Performance by Instrument
- Trading Session Analysis
- Risk vs Reward Scatter Plots

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## ⚠️ Disclaimer

This software is for educational and analytical purposes only. Past performance does not guarantee future results. Always conduct your own research before making trading decisions.

## 🆘 Support

For support, please open an issue in the GitHub repository or contact the development team.

---

**Happy Trading! 📈**