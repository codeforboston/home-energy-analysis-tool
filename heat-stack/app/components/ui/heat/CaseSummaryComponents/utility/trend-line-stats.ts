type Point = { x: number; y: number }

/**
 * R² (coefficient of determination) of a straight line y = slope * x + intercept
 * against a set of points. 1 = perfect fit, 0 = no better than the mean.
 */
export function calculateRSquared(
        points: Point[],
        slope: number,
        intercept = 0,
): number {
        if (points.length === 0) return 0
        const meanY = points.reduce((sum, p) => sum + p.y, 0) / points.length
        let ssResidual = 0
        let ssTotal = 0
        for (const p of points) {
                const predicted = slope * p.x + intercept
                ssResidual += (p.y - predicted) ** 2
                ssTotal += (p.y - meanY) ** 2
        }
        return ssTotal === 0 ? 0 : 1 - ssResidual / ssTotal
}