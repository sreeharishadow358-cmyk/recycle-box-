// In-memory storage for latest water data
let latestWaterData = {
    tds: 0,
    turbidity: 0,
    ph: null, // Make ph optional and default to null
    category: 'Unknown',
    timestamp: null
};

// Classification logic (supports optional pH)
const classifyWater = (tds, turbidity, ph) => {
    // If pH is provided, it must be between 6.5 and 8.5 for gardening. If not provided, we ignore pH.
    const isPhValidForGardening = ph == null || (ph >= 6.5 && ph <= 8.5);

    if (tds < 300 && turbidity < 5 && isPhValidForGardening) {
        return 'Gardening 🌱';
    } else if (tds < 600 && turbidity < 10) {
        return 'Floor Cleaning 🧹';
    } else if (tds < 900) {
        return 'Secondary Washing 👕';
    } else {
        return 'Toilet / Reject';
    }
};

// @desc    Receive water data from ESP8266
// @route   POST /api/water
// @access  Public
const addWaterData = (req, res) => {
    const { tds, turbidity, ph } = req.body;

    // Validate data - tds and turbidity are required, ph is optional
    if (tds == null || turbidity == null) {
        return res.status(400).json({ error: 'Please provide tds and turbidity' });
    }

    const numericPh = ph != null ? Number(ph) : null;
    const category = classifyWater(Number(tds), Number(turbidity), numericPh);

    latestWaterData = {
        tds: Number(tds),
        turbidity: Number(turbidity),
        ...(numericPh != null && { ph: numericPh }), // Only add ph to object if it exists
        category,
        timestamp: new Date().toISOString()
    };

    console.log('Received Data:', latestWaterData);

    // Return response
    res.status(200).json({
        tds: Number(tds),
        turbidity: Number(turbidity),
        ...(numericPh != null && { ph: numericPh }),
        category: category
    });
};

// @desc    Get latest water data
// @route   GET /api/water
// @access  Public
const getWaterData = (req, res) => {
    res.status(200).json(latestWaterData);
};

module.exports = {
    addWaterData,
    getWaterData
};
