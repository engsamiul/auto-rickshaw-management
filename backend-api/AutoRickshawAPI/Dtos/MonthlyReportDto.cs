namespace AutoRickshawGarage.Api.Dtos;

public class MonthlyReportDto
{
    public int Year { get; set; }
    public int Month { get; set; }
    public decimal TotalCollection { get; set; }
    public decimal TotalExpense { get; set; }
    public decimal NetProfit { get; set; }
    public List<VehicleMonthlyBreakdownDto> Vehicles { get; set; } = new();
}

public class VehicleMonthlyBreakdownDto
{
    public int VehicleId { get; set; }
    public string RegistrationNumber { get; set; } = string.Empty;
    public decimal TotalCollection { get; set; }
    public decimal TotalExpense { get; set; }
    public decimal NetProfit { get; set; }
}