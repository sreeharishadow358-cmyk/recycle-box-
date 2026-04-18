const express = require('express');
const cors = require('cors');
const waterRoutes = require('./routes/water');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/water', waterRoutes);

// Base route for testing
app.get('/', (req, res) => {
    res.json({ message: 'Welcome to WOTA BOX API' });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on http://0.0.0.0:${PORT}`);
});
