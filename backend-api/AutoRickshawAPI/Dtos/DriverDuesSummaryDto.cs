namespace AutoRickshawGarage.Api.Dtos;

public class DriverDuesSummaryDto
{
    public int DriverId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public decimal TotalExpectedRent { get; set; }
    public decimal TotalPaid { get; set; }
    public decimal TotalDue { get; set; }
}