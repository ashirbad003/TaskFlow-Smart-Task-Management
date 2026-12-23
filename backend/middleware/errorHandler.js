const errorHandler = (error, req, res, next) => {
    const candidateStatus = error.statusCode || error.status;
    const statusCode = (candidateStatus >= 400 && candidateStatus <= 599 ? candidateStatus : null) ||
        (error.name === "ValidationError" || error.name === "CastError" ? 400 : 500);
    const message = statusCode === 500 ? "An unexpected error occurred." : error.message;
    const response = {
        success: false,
        error: { message }
    };

    if (error.details) {
        response.error.details = error.details;
    }

    res.status(statusCode).json(response);
};

module.exports = errorHandler;