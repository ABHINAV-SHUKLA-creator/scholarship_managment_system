class ApiResponse {
    /**
     * Creates an ApiResponse instance.
     * @param {number} statusCode - The HTTP status code.
     * @param {string} message - The response message.
     * @param {any} data - The response data.
     */
    constructor(statusCode, message='Success', data = null) {
        this.success = statusCode < 400 ? true : false
        this.statusCode = statusCode
        this.message = message
        this.data = data
    }
}
export default ApiResponse
