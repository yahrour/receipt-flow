import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../../components/ui/input-group";
import { Search, XIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { RECEIPT_CATEGORIES } from "@/constants";
import { DateNav } from "../../components/DateNav";
import { formatCategory } from "@/lib/format";

export function ActionBar({
  searchValue,
  onSearchValueChange,
  category,
  setCategory,
  date,
  setDate,
}: {
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  category: string | null;
  setCategory: React.Dispatch<React.SetStateAction<string | null>>;
  date: Date;
  setDate: React.Dispatch<React.SetStateAction<Date>>;
}) {
  return (
    <div className="flex items-center justify-between gap-2 max-sm:flex-col">
      <InputGroup>
        <InputGroupInput
          placeholder="Search merchant"
          value={searchValue}
          onChange={(event) => onSearchValueChange(event.target.value)}
          id="searchInput"
        />
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        {searchValue && (
          <InputGroupAddon align="inline-end">
            <button
              type="button"
              aria-label="Clear search"
              className="cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => onSearchValueChange("")}
            >
              <XIcon />
            </button>
          </InputGroupAddon>
        )}
      </InputGroup>
      <div className="flex items-center gap-2 w-full">
        <Select
          value={category || "all"}
          onValueChange={(value) => setCategory(value === "all" ? null : value)}
        >
          <SelectTrigger className="h-10 px-3! py-5! flex-3/4 min-w-0">
            <SelectValue placeholder="Select a category" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Categories</SelectLabel>
              <SelectItem value="all">All</SelectItem>
              {RECEIPT_CATEGORIES.map((value) => (
                <SelectItem value={value} key={value}>
                  {formatCategory(value)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <DateNav date={date} setDate={setDate} />
      </div>
    </div>
  );
}
