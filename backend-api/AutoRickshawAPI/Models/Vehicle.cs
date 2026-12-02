using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AutoRickshawGarage.Api.Models;

public class Vehicle
{
    public int Id { get; set; }

    [Required, MaxLength(30)]
    public string RegistrationNumber { get; set; } = string.Empty;

    [MaxLength(50)]
    public string? Make { get; set; }

    [MaxLength(50)]
    public string? Model { get; set; }

    public int? YearOfManufacture { get; set; }

    [MaxLength(30)]
    public string? Color { get; set; }

    public DateTime? PurchaseDate { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal PurchasePrice { get; set; }

    public bool IsActive { get; set; } = true;

    // Currently assigned driver (optional)
    public int? DriverId { get; set; } 
    public Driver? Driver { get; set; } 

    public ICollection<DailyCollection> DailyCollections { get; set; } = new List<DailyCollection>();
    public ICollection<Expense> Expenses { get; set; } = new List<Expense>();
}