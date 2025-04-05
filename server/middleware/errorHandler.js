const errorHandler = (err, req, res, next) => {
    // Log error details for debugging
    console.error("Error Details:", {
        name: err.name,
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
        path: req.path,
        method: req.method,
        timestamp: new Date().toISOString()
    });

    // Determine status code
    const statusCode = err.statusCode || 500;
    
    // Prepare error response
    const errorResponse = {
        success: false,
        message: err.message || "Internal Server Error",
        error: err.error || [],
    };

    // Add stack trace in development mode only
    if (process.env.NODE_ENV === 'development') {
        errorResponse.stack = err.stack;
    }

    // Send response
    res.status(statusCode).json(errorResponse);
};

export default errorHandler;
