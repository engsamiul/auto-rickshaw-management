using System.ComponentModel.DataAnnotations.Schema;

namespace AutoRickshawGarage.Api.Models;

public class DailyCollection
{
    public int Id { get; set; }
    public DateTime CollectionDate { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal AmountCollected { get; set; }

    // Snapshot of the driver's DailyRent on the day of collection
    [Column(TypeName = "decimal(18,2)")]
    public decimal ExpectedRent { get; set; }

    // ExpectedRent - AmountCollected (calculated by the API)
    [Column(TypeName = "decimal(18,2)")]
    public decimal DueAmount { get; set; }

    public string? Notes { get; set; }

    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }

    public int DriverId { get; set; }
    public Driver? Driver { get; set; }
}