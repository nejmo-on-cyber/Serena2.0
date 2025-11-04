import { LucideIcon } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconColor: string;
  darkMode: boolean;
  onClick?: () => void;
}

export default function KPICard({
  title,
  value,
  icon: Icon,
  iconColor,
  darkMode,
  onClick,
}: KPICardProps) {
  // Determine text size based on value length and screen size
  const getValueTextSize = () => {
    const valueStr = String(value);
    if (valueStr.length > 12) return "text-xs sm:text-sm md:text-base lg:text-base xl:text-lg";
    if (valueStr.length > 8) return "text-sm sm:text-base md:text-lg lg:text-lg xl:text-xl";
    return "text-sm sm:text-base md:text-lg lg:text-lg xl:text-xl 2xl:text-2xl";
  };

  return (
    <div
      className={`p-2 sm:p-3 md:p-4 lg:p-4 xl:p-6 rounded-lg sm:rounded-xl shadow-sm border transition-all duration-200 hover:shadow-md card-hover cursor-pointer group ${
        darkMode
          ? "bg-gray-800 border-gray-700 hover:bg-gray-750"
          : "bg-white border-gray-200 hover:bg-gray-50"
      }`}
      onClick={onClick}
      data-oid="-sy0axd"
    >
      <div className="flex items-center justify-between" data-oid="zgb3sm.">
        <div className="min-w-0 flex-1" data-oid=":s18fl5">
          <p
            className={`text-xs font-medium truncate ${darkMode ? "text-gray-400" : "text-gray-600"}`}
            data-oid="irkwldh"
          >
            {title}
          </p>
          <p
            className={`${getValueTextSize()} font-bold mt-0.5 sm:mt-1 ${darkMode ? "text-white" : "text-gray-900"}`}
            data-oid="fgb:jv9"
          >
            {value}
          </p>
        </div>
        <Icon
          className={`w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 lg:w-6 lg:h-6 xl:w-8 xl:h-8 ${iconColor} transition-transform group-hover:scale-110`}
          data-oid=":6k3uws"
        />
      </div>
    </div>
  );
}
